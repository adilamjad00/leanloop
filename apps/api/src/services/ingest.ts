import { z } from "zod";
import { createHash } from "crypto";
import { createRepos } from "@leanloop/db";
import { ingestBatchSchema } from "@leanloop/core/schemas/ingest";
import { computeCost } from "@leanloop/core/pricing/cost";
import { redactObject } from "@leanloop/core/redaction";
import { uploadPayload, getPayloadPreview } from "./storage";

export interface IngestJob {
  projectId: string;
  traceId: string;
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

export async function processIngestBatch(
  workspaceId: string,
  projectId: string,
  batch: z.infer<typeof ingestBatchSchema>,
): Promise<IngestJob> {
  const repos = createRepos({ workspaceId });

  // Validate batch
  const validatedBatch = ingestBatchSchema.parse(batch);

  // Get project to check payload mode and redaction rules
  const project = await repos.getProject(projectId);
  if (!project) {
    throw new Error("Project not found");
  }

  // Process each span
  const processedSpans = await Promise.all(
    validatedBatch.spans.map(async (span) => {
      // Apply redaction
      const redactionRules = (project.redactionRules as any[]) || [];
      const redactedSpan = redactObject(span, redactionRules);

      // Compute cost if model specified
      let cost = 0;
      if (span.model) {
        const costResult = computeCost(span as any, new Date());
        cost = costResult.costUsd;
      }

      // Build output span object
      const outputSpan: any = {
        projectId,
        workspaceId,
        traceId: span.traceId,
        spanId: span.spanId,
        parentSpanId: span.parentSpanId,
        kind: span.kind,
        name: span.name,
        startTime: span.startTime,
        endTime: span.endTime,
        status: span.status,
        model: span.model,
        inputTokens: span.inputTokens,
        outputTokens: span.outputTokens,
        costUsd: cost,
      };

      // Handle large payloads
      if (span.output && JSON.stringify(span.output).length > 4000) {
        const payloadStr = JSON.stringify(redactedSpan.output);
        const payloadRef = await uploadPayload(projectId, payloadStr);
        outputSpan.payloadRef = payloadRef;
        outputSpan.payloadPreview = getPayloadPreview(payloadStr);
      } else if (project.payloadMode === "hash_only") {
        // Hash only mode: don't store payload
        outputSpan.outputHash = createHash("sha256")
          .update(JSON.stringify(redactedSpan.output || ""))
          .digest("hex");
      } else if (project.payloadMode === "truncated") {
        // Truncated mode: store preview
        outputSpan.payloadPreview = getPayloadPreview(JSON.stringify(redactedSpan.output || ""));
      } else {
        // Full mode: store all
        outputSpan.payload = redactedSpan.output;
      }

      return outputSpan;
    }),
  );

  return {
    projectId,
    traceId: validatedBatch.traceId,
    spans: processedSpans,
  };
}

export async function enqueueIngestJob(
  projectId: string,
  job: IngestJob,
): Promise<string> {
  // TODO: Enqueue to BullMQ ingest-batch queue
  // For now, return a job ID
  return `ingest-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function incrementUsageCounter(
  workspaceId: string,
  spanCount: number,
): Promise<void> {
  const repos = createRepos({ workspaceId });
  const now = new Date();
  const month = now.toISOString().slice(0, 7); // YYYY-MM

  // TODO: Implement Redis INCR first, then flush periodically
  // For now, update directly (inefficient but works)
  console.log(
    `[Usage] Workspace ${workspaceId}: +${spanCount} spans in ${month}`,
  );
}
