import { Queue, Worker } from "bullmq";
import pino from "pino";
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
import { scheduleRetentionJobs } from "./services/retention-scheduler";

const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  redact: {
    paths: ["request.body", "response.content"],
    remove: true,
  },
});

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

async function setupQueues() {
  const redis = new URL(redisUrl);
  const connection = {
    host: redis.hostname,
    port: Number(redis.port || 6379),
    username: redis.username ? decodeURIComponent(redis.username) : undefined,
    password: redis.password ? decodeURIComponent(redis.password) : undefined,
    db: Number(redis.pathname.slice(1) || 0),
    tls: redis.protocol === "rediss:" ? {} : undefined,
  };

  const ingestConcurrency = Number(process.env.INGEST_CONCURRENCY ?? 10);
  if (!Number.isSafeInteger(ingestConcurrency) || ingestConcurrency < 1) {
    throw new Error("INGEST_CONCURRENCY must be a positive integer");
  }

  // Create workers
  const workers = [
    new Worker("ingest-batch", ingestBatchProcessor, {
      connection,
      concurrency: ingestConcurrency,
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

  if (process.env.RETENTION_ENABLED === "true") {
    const retentionQueue = new Queue("retention", { connection });
    try {
      await scheduleRetentionJobs(retentionQueue);
    } finally {
      await retentionQueue.close();
    }
  }

  // Event handlers
  for (const worker of workers) {
    worker.on("completed", (job) => {
      logger.debug({ jobId: job.id, queue: job.queueName, status: "completed" });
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
    process.exit(0);
  });
}

setupQueues().catch((err) => {
  logger.error(err);
  process.exit(1);
});
