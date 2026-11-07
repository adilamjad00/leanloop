import pino from "pino";
import { Queue, Worker } from "bullmq";
import { createClient } from "redis";
import {
  ingestBatchProcessor,
  assembleProcessor,
  detectProcessor,
  aggregateProcessor,
  rollupProcessor,
  importFileProcessor,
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

  // Define queues
  const queues = {
    ingestBatch: new Queue("ingest-batch", { connection }),
    assemble: new Queue("assemble", { connection }),
    detect: new Queue("detect", { connection }),
    aggregate: new Queue("aggregate", { connection }),
    rollup: new Queue("rollup", { connection, defaultJobOptions: { repeat: { pattern: "*/5 * * * *" } } }),
    importFile: new Queue("import-file", { connection }),
  };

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
  ];

  // Event handlers
  workers.forEach((worker) => {
    worker.on("completed", (job) => {
      logger.info({ jobId: job.id, queue: job.queueName, status: "completed" });
    });

    worker.on("failed", (job, err) => {
      logger.error(
        { jobId: job?.id, queue: job?.queueName, error: err.message },
        "Job failed",
      );
    });
  });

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
