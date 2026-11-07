import { createRepos } from "@leanloop/db";
import { getPatch, compareTraces } from "../services/patch-generator";
import type { Job } from "bullmq";

export interface ReplayJob {
  workspaceId: string;
  projectId: string;
  experimentId: string;
  traceId: string;
  patchStrategy: string;
}

// biome-ignore lint/suspicious/noExplicitAny: Type from database layer
export async function replayProcessor(job: Job<ReplayJob>) {
  const { workspaceId, projectId, experimentId, traceId, patchStrategy } = job.data;

  console.log(`[replay] Running experiment ${experimentId} with patch ${patchStrategy}`);

  try {
    const repos = createRepos({ workspaceId });

    // Get original trace
    const originalTrace = await repos.getTrace(traceId, projectId);
    if (!originalTrace) {
      throw new Error(`Trace ${traceId} not found`);
    }

    // Get the patch strategy
    const patch = getPatch(patchStrategy);
    if (!patch) {
      throw new Error(`Unknown patch strategy: ${patchStrategy}`);
    }

    // Apply patch to create candidate trace
    // biome-ignore lint/suspicious/noExplicitAny: Type from database layer
    const candidateTrace = patch.apply(originalTrace as any);

    // Compare traces
    const comparison = compareTraces(
      // biome-ignore lint/suspicious/noExplicitAny: Type from database layer
      originalTrace as any,
      candidateTrace,
    );

    // Determine verdict
    const verdict =
      comparison.costSavingsPercent > 10 && comparison.outcomeImproved
        ? "pass"
        : comparison.costSavingsPercent < 0
          ? "fail"
          : "inconclusive";

    // Update experiment with results
    console.log(`[replay] Experiment ${experimentId} verdict: ${verdict}`);
    console.log(`[replay] Cost savings: ${comparison.costSavingsPercent.toFixed(1)}%`);

    job.updateProgress(100);
    return {
      experimentId,
      verdict,
      costSavings: comparison.costSavings,
      costSavingsPercent: comparison.costSavingsPercent,
      tokenReduction:
        comparison.originalTokens - comparison.patchedTokens,
      spansRemoved: comparison.originalSpans - comparison.patchedSpans,
    };
  } catch (error) {
    console.error(`[replay] Error: ${error}`);
    throw error;
  }
}
