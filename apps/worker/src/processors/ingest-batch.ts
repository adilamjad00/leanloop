import { Job } from "bullmq";
import { createRepos } from "@leanloop/db";

export interface IngestBatchJob {
  workspaceId: string;
  projectId: string;
  spans: Array<{
    projectId: string;
    workspaceId: string;
    traceId: string;
    spanId: string;
    parentSpanId: string | null;
    kind: string;
    name: string;
    startTime: string;
    endTime: string;
    status: string;
    model?: string;
    inputTokens?: number;
    outputTokens?: number;
    costUsd?: number;
    payloadRef?: string;
    payloadPreview?: string;
  }>;
}

export async function ingestBatchProcessor(job: Job<IngestBatchJob>) {
  const { workspaceId, projectId, spans } = job.data;

  console.log(`[ingest-batch] Processing ${spans.length} spans for project ${projectId}`);

  try {
    const repos = createRepos({ workspaceId });

    // Upsert trace
    const traceId = spans[0]?.traceId;
    if (!traceId) throw new Error("No trace ID in batch");

    let trace = await repos.getTrace(traceId, projectId);

    if (!trace) {
      // Create new trace
      trace = await repos.createTrace({
        workspaceId,
        projectId,
        traceId,
        spanCount: spans.length,
        totalCostUsd: spans.reduce((sum, s) => sum + (s.costUsd || 0), 0),
      });
    } else {
      // Update existing trace
      trace = await repos.updateTrace?.(traceId, projectId, {
        spanCount: spans.length,
        lastSeenAt: new Date(),
      });
    }

    // Insert spans (batch insert for performance)
    const insertedSpans = await repos.createSpans(spans);

    console.log(
      `[ingest-batch] Inserted ${insertedSpans.length} spans for trace ${traceId}`,
    );

    // Enqueue assemble job
    job.updateProgress(100);
    return {
      traceId,
      spanCount: spans.length,
      status: "ingested",
    };
  } catch (error) {
    console.error(`[ingest-batch] Error: ${error}`);
    throw error;
  }
}
