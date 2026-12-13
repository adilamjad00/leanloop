import { StringDecoder } from "node:string_decoder";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { type IngestBatch, ingestBatchSchema } from "@leanloop/core/schemas/ingest";
import { createRepos } from "@leanloop/db";
import { processIngestBatch } from "@leanloop/ingest/batch";
import { bucketName, s3Client } from "@leanloop/ingest/storage";
import { assertSpanQuota, recordSpanUsage } from "@leanloop/ingest/usage";
import type { Job } from "bullmq";
import { persistIngestBatch } from "./ingest-batch";

export interface ImportFileJob {
  workspaceId: string;
  projectId: string;
  s3Key: string;
  uploadId: string;
  fileSize: number;
  etag?: string;
  versionId?: string;
}

const sdk = { name: "leanloop-jsonl", version: "1" };
const maxLineBytes = 2 * 1024 * 1024;

async function* readLines(stream: AsyncIterable<Uint8Array>) {
  const decoder = new StringDecoder("utf8");
  let buffer = "";
  for await (const chunk of stream) {
    buffer += decoder.write(Buffer.from(chunk));
    let end = buffer.indexOf("\n");
    while (end !== -1) {
      const line = buffer.slice(0, end);
      if (Buffer.byteLength(line) > maxLineBytes) throw new Error("JSONL line exceeds 2 MiB");
      yield { line, bytes: Buffer.byteLength(line) + 1 };
      buffer = buffer.slice(end + 1);
      end = buffer.indexOf("\n");
    }
    if (Buffer.byteLength(buffer) > maxLineBytes) throw new Error("JSONL line exceeds 2 MiB");
  }
  buffer += decoder.end();
  if (buffer) yield { line: buffer, bytes: Buffer.byteLength(buffer) };
}

export async function importFileProcessor(job: Job<ImportFileJob>) {
  const { workspaceId, projectId, uploadId, s3Key, fileSize, etag, versionId } = job.data;
  const project = await createRepos({ workspaceId }).getProject(projectId);
  if (!project || s3Key !== `uploads/${projectId}/${uploadId}/traces.jsonl`) {
    throw new Error("Invalid import project or object");
  }
  const object = await s3Client.send(
    new GetObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
      IfMatch: etag,
      VersionId: versionId,
    }),
  );
  if (!object.Body || object.ContentLength !== fileSize) throw new Error("Import object changed");

  const traceBatches = new Map<string, IngestBatch["spans"]>();
  let bytesProcessed = 0;
  let batchBytes = 0;
  let batchSize = 0;
  let lineCount = 0;
  let successCount = 0;
  let errorCount = 0;

  async function flush() {
    if (batchSize) await assertSpanQuota(workspaceId, batchSize);
    for (const spans of traceBatches.values()) {
      const prepared = await processIngestBatch(
        workspaceId,
        projectId,
        {
          sdk,
          environment: "import",
          spans,
        },
        project,
      );
      const result = await persistIngestBatch(prepared);
      await recordSpanUsage(workspaceId, result.insertedCount);
      successCount += spans.length;
    }
    await job.updateProgress(Math.min(99, Math.floor((bytesProcessed / fileSize) * 100)));
    traceBatches.clear();
    batchSize = 0;
    batchBytes = 0;
  }

  for await (const { line, bytes } of readLines(object.Body as AsyncIterable<Uint8Array>)) {
    bytesProcessed += bytes;
    batchBytes += bytes;
    if (line.trim()) {
      lineCount++;
      let raw: unknown;
      try {
        raw = JSON.parse(line);
      } catch {
        raw = null;
      }
      const parsed = ingestBatchSchema.safeParse({ sdk, spans: [raw] });
      const span = parsed.success ? parsed.data.spans[0] : undefined;
      if (!span) {
        errorCount++;
      } else {
        const spans = traceBatches.get(span.traceId) ?? [];
        spans.push(span);
        traceBatches.set(span.traceId, spans);
        batchSize++;
      }
    }
    if (batchSize >= 256 || batchBytes >= 2 * 1024 * 1024) await flush();
  }

  if (bytesProcessed !== fileSize) throw new Error("Import object length mismatch");
  await flush();
  if (!successCount) throw new Error("No valid spans found in the import file");
  await job.updateProgress(100);
  return { lineCount, successCount, errorCount, bytesProcessed };
}
