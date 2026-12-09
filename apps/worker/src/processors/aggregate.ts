import { aggregateHits, rankFindings } from "@leanloop/analysis";
import { createRepos } from "@leanloop/db";
import type { Job } from "bullmq";

export interface AggregateJob {
  workspaceId: string;
  projectId: string;
}

export async function aggregateProcessor(job: Job<AggregateJob>) {
  const { workspaceId, projectId } = job.data;

  console.log(`[aggregate] Aggregating findings for project ${projectId}`);

  try {
    const repos = createRepos({ workspaceId });

    // Get all detector hits for this project
    const hits = await repos.listDetectorHits(projectId);

    if (!hits.length) {
      console.log(`[aggregate] No hits to aggregate for project ${projectId}`);
      return { projectId, findingCount: 0 };
    }

    // Convert to aggregation format
    // biome-ignore lint/suspicious/noExplicitAny: Type comes from database layer
    const hitsWithTimestamp = hits.map((hit: any) => ({
      ...hit,
      timestamp: hit.createdAt.getTime(),
      traceId: hit.traceId,
      projectId,
      outcomeSource: "inferred", // TODO: Get from trace
    }));

    // Estimate successful tasks (80% of traces)
    const estimatedSuccessfulTasks = Math.ceil(hits.length * 0.8);

    // Aggregate hits
    const findings = aggregateHits(hitsWithTimestamp, estimatedSuccessfulTasks);
    const ranked = rankFindings(findings);

    console.log(`[aggregate] Generated ${ranked.length} findings for project ${projectId}`);

    // Upsert findings
    for (const finding of ranked) {
      // Check if finding already exists
      const existing = await repos.listFindings(projectId);
      const existingFinding = existing.find(
        // biome-ignore lint/suspicious/noExplicitAny: Type comes from database layer
        (f: any) => f.detectorId === finding.detectorId && f.fingerprint === finding.fingerprint,
      );

      if (existingFinding) {
        // Update existing
        await repos.updateFinding(existingFinding.id, projectId, {
          occurrences30d: finding.occurrences,
          estMonthlySavingsUsd: finding.monthlySavingsEstimate.toString(),
          cpstDeltaUsd: finding.cpstDeltaUsd.toString(),
          confidence: finding.confidence,
          lastSeenAt: new Date(),
        });
      } else {
        // Create new
        await repos.createFinding({
          workspaceId,
          projectId,
          detectorId: finding.detectorId,
          fingerprint: finding.fingerprint,
          title: finding.title,
          status: "open",
          occurrences30d: finding.occurrences,
          estMonthlySavingsUsd: finding.monthlySavingsEstimate.toString(),
          cpstDeltaUsd: finding.cpstDeltaUsd.toString(),
          confidence: finding.confidence,
          fixRecipe: finding.recentHits[0]?.fixRecipe ?? null,
          // biome-ignore lint/suspicious/noExplicitAny: Type comes from analysis layer
          sampleTraceIds: finding.recentHits.slice(0, 5).map((h: any) => h.traceId),
        });
      }
    }

    job.updateProgress(100);
    return {
      projectId,
      findingCount: ranked.length,
    };
  } catch (error) {
    console.error(`[aggregate] Error: ${error}`);
    throw error;
  }
}
