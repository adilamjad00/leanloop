// TODO: Move to shared services package
// import { streamJsonlFromS3 } from "@leanloop/api/services/file-upload";
// import { enqueueIngestJob, processIngestBatch } from "@leanloop/api/services/ingest";
import { ingestBatchSchema } from "@leanloop/core/schemas/ingest";
import type { Job } from "bullmq";

export interface ImportFileJob {
  workspaceId: string;
  projectId: string;
  s3Key: string;
  uploadId: string;
}

export async function importFileProcessor(job: Job<ImportFileJob>) {
  const { workspaceId, projectId, s3Key, uploadId } = job.data;

  console.log(`[import-file] Starting import from ${s3Key}`);
  console.log(`[import-file] TODO: Implement file import processor`);

  // TODO: Implement file import processor
  // This processor currently disabled due to cross-app imports

  try {
    // Placeholder implementation
    return {
      lineCount: 0,
      successCount: 0,
      errorCount: 0,
    };
  } catch (error) {
    console.error(`[import-file] Error:`, error);
    throw error;
  }
}

/*
export async function importFileProcessorOriginal(job: Job<ImportFileJob>) {
  const { workspaceId, projectId, s3Key, uploadId } = job.data;

  console.log(`[import-file] Starting import from ${s3Key}`);

  let lineCount = 0;
  let successCount = 0;
  let errorCount = 0;
  const startTime = Date.now();

  try {
    // Stream JSONL from S3 line by line
    // const { lineCount: totalLines, bytesProcessed } = await streamJsonlFromS3(
    //   s3Key,
    //   async (line: string) => {
    //     lineCount++;

    //     try {
    //       // Parse JSON line
    //       const batch = JSON.parse(line);

    //       // Validate batch format
    //       const validatedBatch = ingestBatchSchema.parse(batch);

    //       // Process batch
    //       const job = await processIngestBatch(workspaceId, projectId, validatedBatch);

    //       // Enqueue ingest job
    //       await enqueueIngestJob(projectId, job);

    //       successCount++;
    //     } catch (error) {
    //       errorCount++;
    //       console.error(`[import-file] Error on line ${lineCount}:`, error);
    //     }

    //     // Update progress every 100 lines
    //     if (lineCount % 100 === 0) {
          const progress = Math.round((lineCount / totalLines) * 100);
          job.updateProgress(progress);
          console.log(`[import-file] Progress: ${progress}% (${lineCount}/${totalLines} lines)`);
        }
      },
    );

    const elapsed = Date.now() - startTime;
    const throughput = Math.round((lineCount / elapsed) * 1000); // lines per second

    console.log(
      `[import-file] Completed: ${lineCount} lines, ${successCount} ingested, ${errorCount} errors in ${elapsed}ms (${throughput} lines/sec)`,
    );

    job.updateProgress(100);
    return {
      uploadId,
      lineCount,
      successCount,
      errorCount,
      bytesProcessed,
      elapsedMs: elapsed,
    };
  } catch (error) {
    console.error("[import-file] Fatal error:", error);
    throw error;
  }
}
*/
