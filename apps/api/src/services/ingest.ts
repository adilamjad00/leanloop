import type { IngestJob } from "@leanloop/ingest/batch";
import { Queue } from "bullmq";
import pino from "pino";
import { recordSpanUsage } from "./usage";

export { processIngestBatch, type IngestJob } from "@leanloop/ingest/batch";
const logger = pino();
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
