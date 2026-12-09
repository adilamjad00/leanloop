import { aggregateHits, assembleTrace, inferOutcome } from "@leanloop/analysis";
import type { DetectorHit, OutcomeSource, SpanNode } from "@leanloop/core";
import { createRepos } from "@leanloop/db";
import { d2, getDetector, runAll } from "@leanloop/detectors";
import type { Job } from "bullmq";

type StoredSpan = Parameters<ReturnType<typeof createRepos>["ingestTraceBatch"]>[2][number];
type QueuedSpan = Omit<StoredSpan, "startTime" | "endTime" | "costUsd"> & {
  startTime: string;
  endTime: string;
  costUsd?: number;
};

export interface IngestBatchJob {
  workspaceId: string;
  projectId: string;
  spans: QueuedSpan[];
}

export async function ingestBatchProcessor(job: Job<IngestBatchJob>) {
  const { workspaceId, projectId, spans } = job.data;
  const traceId = spans[0]?.traceId;
  if (!traceId || spans.some((span) => span.traceId !== traceId)) {
    throw new Error("An ingest job must contain spans for one trace");
  }

  const repos = createRepos({ workspaceId });
  await repos.ingestTraceBatch(
    projectId,
    traceId,
    spans.map((span) => ({
      ...span,
      startTime: new Date(span.startTime),
      endTime: new Date(span.endTime),
      costUsd: span.costUsd?.toFixed(6),
    })),
  );

  const findingCount = await repos.analyzeTrace(
    projectId,
    traceId,
    (rows, trace, project) => {
      const graph = assembleTrace({
        projectId,
        traceId,
        taskType: trace.taskType,
        spans: rows.map(
          (span): SpanNode => ({
            spanId: span.spanId,
            parentSpanId: span.parentSpanId,
            kind: span.kind as SpanNode["kind"],
            name: span.name,
            startTime: span.startTime.getTime(),
            endTime: span.endTime.getTime(),
            status: span.status as SpanNode["status"],
            provider: span.provider ?? undefined,
            model: span.model ?? undefined,
            inputTokens: span.inputTokens ?? undefined,
            outputTokens: span.outputTokens ?? undefined,
            cacheReadTokens: span.cacheReadTokens ?? undefined,
            cacheWriteTokens: span.cacheWriteTokens ?? undefined,
            reasoningTokens: span.reasoningTokens ?? undefined,
            costUsd: span.costUsd === null ? null : Number(span.costUsd),
            inputHash: span.inputHash ?? undefined,
            outputHash: span.outputHash ?? undefined,
            messageHashes: span.messageHashes ?? undefined,
            toolDefsHash: span.toolDefsHash ?? undefined,
            toolDefs: (span.toolDefs as SpanNode["toolDefs"]) ?? undefined,
            toolCallsRequested: (span.toolCalls as SpanNode["toolCallsRequested"]) ?? undefined,
            toolArgsHash: span.toolArgsHash ?? undefined,
            resultTokens: span.resultTokens ?? undefined,
            attributes: (span.attributes as SpanNode["attributes"]) ?? {},
          }),
        ),
      });
      const hasError = graph.spans.some((span) => span.status === "error");
      const inferred = inferOutcome({ trace: graph, hasErrors: hasError });
      const explicit = trace.outcomeSource && trace.outcomeSource !== "inferred";
      graph.outcome =
        explicit && (trace.outcome === "success" || trace.outcome === "failure")
          ? trace.outcome
          : inferred.outcome;
      graph.outcomeSource = explicit ? (trace.outcomeSource as OutcomeSource) : inferred.source;

      const config = project.detectorConfig as {
        enabled?: string[];
        configs?: Record<string, unknown>;
      } | null;
      const redundantToolConfig = config?.configs?.[d2.id] as Partial<d2.D2Config> | undefined;
      const hits = runAll(graph, {
        enabled: new Set(config?.enabled),
        configs: {
          ...config?.configs,
          [d2.id]: {
            ...d2.defaultConfig,
            ...redundantToolConfig,
            mutatingTools: [
              ...(project.mutatingTools ?? []),
              ...(redundantToolConfig?.mutatingTools ?? []),
            ],
          },
        },
      }).map((hit) => ({
        ...hit,
        projectId,
        traceId,
        detectorVersion: Number.parseInt(getDetector(hit.detectorId)?.version ?? "1", 10),
        wastedCostUsd: hit.wastedCostUsd.toFixed(6),
        taskType: graph.taskType,
        createdAt: trace.lastSeenAt,
      }));

      return {
        hits,
        traceUpdate: {
          assembledAt: new Date(),
          taskType: graph.taskType,
          outcome: graph.outcome,
          outcomeSource: graph.outcomeSource,
          hasError,
        },
      };
    },
    (rows, successfulTasks) => {
      const hits = rows.map((hit) => ({
        ...hit,
        severity: hit.severity as DetectorHit["severity"],
        wastedCostUsd: Number(hit.wastedCostUsd),
        wastedTokens: hit.wastedTokens ?? 0,
        evidenceSpanIds: hit.evidenceSpanIds ?? [],
        details: (hit.details as DetectorHit["details"]) ?? {},
        fixRecipe: hit.fixRecipe as DetectorHit["fixRecipe"],
        timestamp: hit.createdAt.getTime(),
        outcomeSource: null,
      }));
      const lastWeek = Date.now() - 7 * 86400000;
      return aggregateHits(hits, successfulTasks).map((finding) => {
        const group = hits.filter(
          (hit) => hit.detectorId === finding.detectorId && hit.fingerprint === finding.fingerprint,
        );
        return {
          workspaceId,
          projectId,
          detectorId: finding.detectorId,
          fingerprint: finding.fingerprint,
          title: finding.title,
          occurrences30d: finding.occurrences,
          affectedTaskTypes: [
            ...new Set(group.flatMap((hit) => (hit.taskType ? [hit.taskType] : []))),
          ],
          wastedCost7dUsd: group
            .filter((hit) => hit.timestamp >= lastWeek)
            .reduce((total, hit) => total + hit.wastedCostUsd, 0)
            .toFixed(6),
          estMonthlySavingsUsd: finding.monthlySavingsEstimate.toFixed(6),
          cpstDeltaUsd: finding.cpstDeltaUsd.toFixed(6),
          confidence: finding.confidence,
          lastSeenAt: new Date(finding.lastOccurrence),
          fixRecipe: finding.recentHits[0]?.fixRecipe,
          sampleTraceIds: [...new Set(finding.recentHits.map((hit) => hit.traceId))].slice(0, 5),
        };
      });
    },
  );
  await job.updateProgress(100);
  return { traceId, spanCount: spans.length, findingCount, status: "ingested" };
}
