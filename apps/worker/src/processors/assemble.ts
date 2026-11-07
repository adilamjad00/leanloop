import { assembleTrace, inferOutcome } from "@leanloop/analysis";
import { createRepos } from "@leanloop/db";
import type { Job } from "bullmq";

export interface AssembleJob {
  workspaceId: string;
  projectId: string;
  traceId: string;
}

export async function assembleProcessor(job: Job<AssembleJob>) {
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
      // biome-ignore lint/suspicious/noExplicitAny: Type comes from database layer
      spans: spans as any,
      taskType: trace.taskType || undefined,
    });

    // Infer outcome (4-level fallback)
    const outcome = inferOutcome({
      trace: traceGraph,
      hits: [], // Will be populated after detection
    });

    // Update trace with assembled state
    await repos.updateTrace?.(traceId, projectId, {
      assembledAt: new Date(),
      outcome: outcome.outcome,
      outcomeSource: outcome.source,
      totalCostUsd: traceGraph.totalCostUsd,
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
