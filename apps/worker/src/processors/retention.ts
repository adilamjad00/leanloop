import {
  expireProjectTraces,
  listRetentionProjects,
  purgeProject,
  purgeWorkspace,
} from "@leanloop/db";
import type { Job } from "bullmq";
import { deleteProjectObjects, deleteTracePayloads } from "../services/retention-storage";

export type RetentionJob =
  | { type: "daily_sweep" }
  | { type: "old_traces"; workspaceId: string; projectId: string; retentionDays?: number }
  | { type: "project_deletion"; workspaceId: string; projectId: string }
  | { type: "workspace_deletion"; workspaceId: string };

async function expire(workspaceId: string, projectId: string, days: number) {
  if (!Number.isInteger(days) || days < 1) throw new Error("Invalid retention period");
  const cutoff = new Date(Date.now() - days * 86400000);
  let total = 0;
  let count: number;
  do {
    count = await expireProjectTraces(workspaceId, projectId, cutoff, deleteTracePayloads);
    total += count;
  } while (count === 100);
  return total;
}

export async function retentionProcessor(job: Job<RetentionJob>) {
  const data = job.data;
  switch (data.type) {
    case "daily_sweep": {
      if (process.env.RETENTION_ENABLED !== "true") return { deletedCount: 0 };
      let deletedCount = 0;
      let failed = 0;
      for (const project of await listRetentionProjects()) {
        try {
          deletedCount += await expire(project.workspaceId, project.projectId, 90);
        } catch {
          failed++;
        }
      }
      if (failed) throw new Error(`Retention sweep failed for ${failed} project(s)`);
      return { deletedCount };
    }
    case "old_traces":
      return {
        deletedCount: await expire(data.workspaceId, data.projectId, data.retentionDays ?? 90),
      };
    case "project_deletion":
      return {
        deletedCount: await purgeProject(data.workspaceId, data.projectId, deleteProjectObjects),
      };
    case "workspace_deletion":
      return { deletedCount: await purgeWorkspace(data.workspaceId, deleteProjectObjects) };
  }
}
