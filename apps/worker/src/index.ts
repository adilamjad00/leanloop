import { Queue, Worker } from "bullmq";
import pino from "pino";
import { createClient } from "redis";
import {
  aggregateProcessor,
  assembleProcessor,
  detectProcessor,
  explainProcessor,
  importFileProcessor,
  ingestBatchProcessor,
  replayProcessor,
  retentionProcessor,
  rollupProcessor,
} from "./processors";

const logger = pino({
  redact: {
    paths: ["request.body", "response.content"],
    remove: true,
  },
});

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
const redis = createClient({ url: redisUrl });

async function setupQueues() {
  await redis.connect();

  const connection = redis;

  // Create workers
  const workers = [
    new Worker("ingest-batch", ingestBatchProcessor, {
      connection,
      concurrency: 10,
    }),
    new Worker("assemble", assembleProcessor, {
      connection,
      concurrency: 20,
    }),
    new Worker("detect", detectProcessor, {
      connection,
      concurrency: 20,
    }),
    new Worker("aggregate", aggregateProcessor, {
      connection,
      concurrency: 5,
    }),
    new Worker("rollup", rollupProcessor, {
      connection,
      concurrency: 1,
    }),
    new Worker("import-file", importFileProcessor, {
      connection,
      concurrency: 2,
    }),
    new Worker("explain", explainProcessor, {
      connection,
      concurrency: 5,
    }),
    new Worker("replay", replayProcessor, {
      connection,
      concurrency: 3,
    }),
    new Worker("retention", retentionProcessor, {
      connection,
      concurrency: 2,
    }),
  ];

  // Event handlers
  for (const worker of workers) {
    worker.on("completed", (job) => {
      logger.info({ jobId: job.id, queue: job.queueName, status: "completed" });
    });

    worker.on("failed", (job, err) => {
      logger.error({ jobId: job?.id, queue: job?.queueName, error: err.message }, "Job failed");
    });
  }

  logger.info("🚀 Worker pools started");

  // Graceful shutdown
  process.on("SIGTERM", async () => {
    logger.info("Shutting down workers...");
    await Promise.all(workers.map((w) => w.close()));
    await redis.disconnect();
    process.exit(0);
  });
}

setupQueues().catch((err) => {
  logger.error(err);
  process.exit(1);
});
