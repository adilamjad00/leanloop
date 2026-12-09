import type { Queue } from "bullmq";
import type { RetentionJob } from "../processors/retention";

export async function scheduleRetentionJobs(queue: Queue<RetentionJob>) {
  await queue.upsertJobScheduler(
    "daily-retention",
    { pattern: "0 0 * * *", tz: "UTC" },
    {
      name: "daily-sweep",
      data: { type: "daily_sweep" },
      opts: {
        attempts: 3,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: 31,
        removeOnFail: 31,
      },
    },
  );
}
