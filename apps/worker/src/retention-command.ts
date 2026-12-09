import { Queue } from "bullmq";
import type { RetentionJob } from "./processors/retention";

async function enqueueRetention() {
  const [type, workspaceId, projectId, days] = process.argv.slice(2);
  const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
  if (!workspaceId || !uuid.test(workspaceId)) throw new Error("Provide a workspace UUID");

  let data: RetentionJob;
  if (type === "workspace_deletion") {
    data = { type, workspaceId };
  } else if (type === "project_deletion" || type === "old_traces") {
    if (!projectId || !uuid.test(projectId)) throw new Error("Provide a project UUID");
    if (type === "old_traces") {
      const retentionDays = days ? Number(days) : 90;
      if (!Number.isSafeInteger(retentionDays) || retentionDays < 1)
        throw new Error("Invalid retention period");
      data = { type, workspaceId, projectId, retentionDays };
    } else {
      data = { type, workspaceId, projectId };
    }
  } else {
    throw new Error("Use old_traces, project_deletion, or workspace_deletion");
  }

  const redis = new URL(process.env.REDIS_URL || "redis://localhost:6379");
  const queue = new Queue<RetentionJob>("retention", {
    connection: {
      host: redis.hostname,
      port: Number(redis.port || 6379),
      username: redis.username ? decodeURIComponent(redis.username) : undefined,
      password: redis.password ? decodeURIComponent(redis.password) : undefined,
      db: Number(redis.pathname.slice(1) || 0),
      tls: redis.protocol === "rediss:" ? {} : undefined,
      maxRetriesPerRequest: 1,
    },
  });
  try {
    const job = await queue.add(type, data, {
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 100,
    });
    console.log(job.id);
  } finally {
    await queue.close();
  }
}

enqueueRetention().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Could not queue retention job");
  process.exitCode = 1;
});
