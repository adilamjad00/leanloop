import { assembleTrace, inferOutcome } from "@leanloop/analysis";
import { createRepos } from "@leanloop/db";
import type { Job } from "bullmq";

export interface AssembleJob {
  workspaceId: string;
  projectId: string;
  traceId: string;
}

export async function assembleProcessor(
  job: Job<AssembleJob>,
): Promise<{ traceId: string; outcome: string; spanCount: number }> {
  const { workspaceId, projectId, traceId } = job.data;

  console.log(`[assemble] Processing trace ${traceId}`);

  try {
    const repos = createRepos({ workspaceId });

    // Get trace and spans
    const trace = await repos.getTrace(traceId, projectId);
    if (!trace) throw new Error("Trace not found");

    const spans = await repos.getSpans(traceId, projectId);
    if (!spans.length) throw new Error("No spans found");

    // Assemble trace graph
    const traceGraph = assembleTrace({
      projectId,
      traceId,
      // biome-ignore lint/suspicious/noExplicitAny: Type comes from database layer
      spans: spans as any,
      taskType: trace.taskType || undefined,
    });

    // Infer outcome (4-level fallback) from span status until detection runs.
    const outcome = inferOutcome({
      trace: traceGraph,
      hasErrors: traceGraph.spans.some((span) => span.status === "error"),
    });

    // Update trace with assembled state
    await repos.updateTrace(traceId, projectId, {
      assembledAt: new Date(),
      outcome: outcome.outcome,
      outcomeSource: outcome.source ?? undefined,
      totalCostUsd: traceGraph.totalCostUsd.toFixed(6),
    });

    console.log(`[assemble] Assembled trace ${traceId}, outcome: ${outcome.outcome}`);

    job.updateProgress(100);
    return {
      traceId,
      outcome: outcome.outcome,
      spanCount: spans.length,
    };
  } catch (error) {
    console.error(`[assemble] Error: ${error}`);
    throw error;
  }
}
