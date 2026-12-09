import { createHash } from "node:crypto";
import { computeCost } from "@leanloop/core/pricing/cost";
import { type RedactionRule, redactObject } from "@leanloop/core/redaction";
import type { IngestBatch } from "@leanloop/core/schemas/ingest";
import { createRepos } from "@leanloop/db";
import { Queue } from "bullmq";
import pino from "pino";
import { getPayloadPreview, uploadPayload } from "./storage";
import { recordSpanUsage } from "./usage";

const logger = pino();

export interface IngestJob {
  workspaceId: string;
  projectId: string;
  traceId: string;
  spans: Array<{
    projectId: string;
    workspaceId: string;
    traceId: string;
    spanId: string;
    parentSpanId: string | null;
    kind: string;
    name: string;
    startTime: string;
    endTime: string;
    status: string;
    model?: string;
    inputTokens?: number;
    outputTokens?: number;
    costUsd?: number;
    payloadRef?: string;
    payloadPreview?: string;
    outputHash?: string;
    toolArgsHash?: string;
    resultTokens?: number;
    messageHashes?: string[];
    toolDefsHash?: string;
    toolDefs?: { name: string; tokens?: number }[];
    cacheReadTokens?: number;
    cacheWriteTokens?: number;
    reasoningTokens?: number;
    provider?: string;
    attributes: Record<string, unknown>;
  }>;
}

export async function processIngestBatch(
  workspaceId: string,
  projectId: string,
  batch: IngestBatch,
  authorizedProject?: { payloadMode: string; redactionRules: unknown },
): Promise<IngestJob> {
  const project = authorizedProject ?? (await createRepos({ workspaceId }).getProject(projectId));
  if (!project) {
    throw new Error("Project not found");
  }

  const rules = Array.isArray(project.redactionRules)
    ? (project.redactionRules as RedactionRule[])
    : [];
  // Process each span
  const processedSpans = await Promise.all(
    batch.spans.map(async (span) => {
      // Apply redaction
      const redacted = redactObject(span, rules) as typeof span;

      // Compute cost if model specified
      const usage = span.kind === "llm" ? span.usage : undefined;
      let cost = span.costUsd ?? 0;
      if (span.kind === "llm" && span.model) {
        const costResult = computeCost({
          ...span,
          ...usage,
          startTime: Date.parse(span.startTime),
          endTime: Date.parse(span.endTime),
          parentSpanId: span.parentSpanId ?? null,
          costUsd: span.costUsd ?? null,
          toolDefs: span.toolDefs?.map((tool) => ({
            name: tool.name,
            tokens: tool.tokens ?? 0,
          })),
        });
        cost = costResult.costUsd ?? cost;
      }

      // Build output span object
      const outputSpan: IngestJob["spans"][number] = {
        projectId,
        workspaceId,
        traceId: span.traceId,
        spanId: span.spanId,
        parentSpanId: span.parentSpanId ?? null,
        kind: span.kind,
        name: span.name,
        startTime: span.startTime,
        endTime: span.endTime,
        status: span.status,
        model: span.kind === "llm" ? span.model : undefined,
        inputTokens: usage?.inputTokens,
        outputTokens: usage?.outputTokens,
        costUsd: cost,
        attributes: redacted.attributes,
        outputHash: span.outputHash,
        toolArgsHash: span.kind === "tool" ? span.toolArgsHash : undefined,
        resultTokens: "resultTokens" in span ? span.resultTokens : undefined,
        ...(span.kind === "llm" && {
          messageHashes: span.messageHashes ?? span.request?.messageHashes,
          toolDefsHash: span.toolDefsHash,
          toolDefs: span.toolDefs,
          provider: span.provider,
          cacheReadTokens: usage?.cacheReadTokens,
          cacheWriteTokens: usage?.cacheWriteTokens,
          reasoningTokens: usage?.reasoningTokens,
        }),
      };

      const response = "response" in redacted ? redacted.response : undefined;
      if (response) {
        const payload = JSON.stringify(response);
        if (project.payloadMode === "hash_only") {
          outputSpan.outputHash = createHash("sha256").update(payload).digest("hex");
        } else {
          outputSpan.payloadPreview = getPayloadPreview(payload);
          if (payload.length > 4000) {
            outputSpan.payloadRef = await uploadPayload(projectId, payload);
          }
        }
      }

      return outputSpan;
    }),
  );

  return {
    workspaceId,
    projectId,
    traceId: batch.spans[0]?.traceId ?? "",
    spans: processedSpans,
  };
}

let ingestQueue: Queue<IngestJob> | undefined;

export async function enqueueIngestJob(job: IngestJob): Promise<string> {
  const redis = new URL(process.env.REDIS_URL || "redis://localhost:6379");
  ingestQueue ??= new Queue<IngestJob>("ingest-batch", {
    connection: {
      host: redis.hostname,
      port: Number(redis.port || 6379),
      username: redis.username ? decodeURIComponent(redis.username) : undefined,
      password: redis.password ? decodeURIComponent(redis.password) : undefined,
      db: Number(redis.pathname.slice(1) || 0),
      tls: redis.protocol === "rediss:" ? {} : undefined,
    },
  });
  const queued = await ingestQueue.add("ingest-batch", job, {
    attempts: 3,
    removeOnComplete: 1000,
    removeOnFail: 1000,
  });
  if (!queued.id) throw new Error("Ingest queue did not return a job ID");
  return queued.id;
}

export async function incrementUsageCounter(workspaceId: string, spanCount: number): Promise<void> {
  try {
    await recordSpanUsage(workspaceId, spanCount);
  } catch (error) {
    // Usage accounting must never fail an accepted ingest; it is reconciled
    // from stored spans if a write is lost.
    logger.warn(
      { workspaceId, errorType: error instanceof Error ? error.name : "unknown" },
      "Failed to record span usage",
    );
  }
}
