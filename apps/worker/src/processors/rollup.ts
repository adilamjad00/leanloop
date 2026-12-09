import { createRepos } from "@leanloop/db";
import type { Job } from "bullmq";

export interface RollupJob {
  workspaceId: string;
  projectId: string;
  day?: string; // YYYY-MM-DD, defaults to today
}

export async function rollupProcessor(job: Job<RollupJob>) {
  const { workspaceId, projectId, day } = job.data;
  const rollupDay = day ? new Date(day) : new Date();

  console.log(`[rollup] Rolling up CPST for project ${projectId} on ${rollupDay.toISOString()}`);

  try {
    const repos = createRepos({ workspaceId });

    // Get all traces for this project on this day
    const traces = await repos.listTraces(projectId);

    // Filter to today's traces
    const dayStart = new Date(rollupDay);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(rollupDay);
    dayEnd.setHours(23, 59, 59, 999);

    // biome-ignore lint/suspicious/noExplicitAny: Type comes from database layer
    const tracesToday = traces.filter((t: any) => {
      const traceTime = new Date(t.firstSeenAt);
      return traceTime >= dayStart && traceTime <= dayEnd;
    });

    console.log(`[rollup] Found ${tracesToday.length} traces for rollup`);

    // Group by task_type and model
    // biome-ignore lint/suspicious/noExplicitAny: Type comes from database layer
    const groups = new Map<string, any[]>();

    for (const trace of tracesToday) {
      const key = `${trace.taskType || ""}:${(trace.models || [])[0] || ""}`;
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)?.push(trace);
    }

    // Compute CPST for each group
    for (const [key, group] of groups) {
      const [taskType, model] = key.split(":");

      // biome-ignore lint/suspicious/noExplicitAny: Type from database layer
      const successCount = group.filter((t: any) => t.outcome === "success").length;
      // biome-ignore lint/suspicious/noExplicitAny: Type from database layer
      const failureCount = group.filter((t: any) => t.outcome === "failure").length;
      // biome-ignore lint/suspicious/noExplicitAny: Type from database layer
      const unknownCount = group.filter((t: any) => t.outcome === "unknown").length;
      // biome-ignore lint/suspicious/noExplicitAny: Type from database layer
      const totalCostUsd = group.reduce((sum: number, t: any) => sum + (t.totalCostUsd || 0), 0);
      // biome-ignore lint/suspicious/noExplicitAny: Type from database layer
      const successTraces = group.filter((t: any) => t.outcome === "success");
      const successCostUsd = successTraces.reduce(
        // biome-ignore lint/suspicious/noExplicitAny: Type from database layer
        (sum: number, t: any) => sum + (t.totalCostUsd || 0),
        0,
      );

      const stats = {
        traces: group.length,
        successes: successCount,
        failures: failureCount,
        unknown: unknownCount,
        totalCostUsd,
        successCostUsd,
      };

      // Calculate CPST
      const cpst = stats.successes > 0 ? stats.successCostUsd / stats.successes : null;

      // Upsert CPST daily record
      await repos.upsertCpstDaily(projectId, rollupDay, taskType || "", model || "", {
        ...stats,
        totalCostUsd: stats.totalCostUsd.toFixed(6),
        successCostUsd: stats.successCostUsd.toFixed(6),
        cpstUsd: cpst === null ? null : cpst.toFixed(6),
        dirty: 0,
      });

      console.log(`[rollup] CPST for ${taskType}/${model}: $${cpst?.toFixed(4) || "N/A"}`);
    }

    job.updateProgress(100);
    return {
      projectId,
      day: rollupDay.toISOString().split("T")[0],
      traceCount: tracesToday.length,
    };
  } catch (error) {
    console.error(`[rollup] Error: ${error}`);
    throw error;
  }
}
