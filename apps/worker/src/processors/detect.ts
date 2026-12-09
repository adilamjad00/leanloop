import { assembleTrace } from "@leanloop/analysis";
import { createRepos } from "@leanloop/db";
import { getDetector, runAll } from "@leanloop/detectors";
import type { Job } from "bullmq";

export interface DetectJob {
  workspaceId: string;
  projectId: string;
  traceId: string;
}

export async function detectProcessor(job: Job<DetectJob>) {
  const { workspaceId, projectId, traceId } = job.data;

  console.log(`[detect] Processing trace ${traceId}`);

  try {
    const repos = createRepos({ workspaceId });

    // Get trace and spans
    const trace = await repos.getTrace(traceId, projectId);
    if (!trace) throw new Error("Trace not found");

    const spans = await repos.getSpans(traceId, projectId);
    if (!spans.length) throw new Error("No spans found");

    // Reconstruct trace graph
    const traceGraph = assembleTrace({
      projectId,
      traceId,
      // biome-ignore lint/suspicious/noExplicitAny: Type from database layer
      spans: spans as any,
      taskType: trace.taskType || undefined,
    });

    // biome-ignore lint/suspicious/noExplicitAny: Type from database layer
    traceGraph.outcome = (trace.outcome as any) || "unknown";
    // biome-ignore lint/suspicious/noExplicitAny: Type from database layer
    traceGraph.outcomeSource = trace.outcomeSource as any;

    // Run all detectors
    const hits = runAll(traceGraph);

    console.log(`[detect] Found ${hits.length} issues in trace ${traceId}`);

    // Store detector hits
    for (const hit of hits) {
      const version = getDetector(hit.detectorId)?.version ?? "1.0.0";
      await repos.createDetectorHit({
        projectId,
        traceId,
        detectorId: hit.detectorId,
        detectorVersion: Number.parseInt(version.split(".")[0] ?? "1", 10),
        fingerprint: hit.fingerprint,
        severity: hit.severity,
        wastedCostUsd: hit.wastedCostUsd.toFixed(6),
        wastedTokens: hit.wastedTokens,
        evidenceSpanIds: hit.evidenceSpanIds,
        details: hit.details,
        fixRecipe: hit.fixRecipe,
        taskType: trace.taskType || undefined,
      });
    }

    job.updateProgress(100);
    return {
      traceId,
      hitCount: hits.length,
    };
  } catch (error) {
    console.error(`[detect] Error: ${error}`);
    throw error;
  }
}
