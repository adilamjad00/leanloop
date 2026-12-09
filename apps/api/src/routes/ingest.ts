import { type IngestBatch, ingestBatchSchema } from "@leanloop/core/schemas/ingest";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { enqueueIngestJob, incrementUsageCounter, processIngestBatch } from "../services/ingest";
import { type OtlpBatch, mapOtlpToNative } from "../services/otlp-mapper";
import { decodeOtlpProtobuf } from "../services/otlp-protobuf";
import { SpanQuotaExceededError, assertSpanQuota } from "../services/usage";

const nativeIngestSchema = ingestBatchSchema.extend({
  projectId: z.guid().optional(),
  workspaceId: z.guid().optional(),
});

async function queueBatch(
  workspaceId: string,
  projectId: string,
  batch: IngestBatch,
  project: Parameters<typeof processIngestBatch>[3],
) {
  await assertSpanQuota(workspaceId, batch.spans.length);
  const spansByTrace = new Map<string, IngestBatch["spans"]>();
  for (const span of batch.spans) {
    const spans = spansByTrace.get(span.traceId) ?? [];
    spans.push(span);
    spansByTrace.set(span.traceId, spans);
  }
  const jobs = await Promise.all(
    [...spansByTrace.values()].map((spans) =>
      processIngestBatch(workspaceId, projectId, { ...batch, spans }, project),
    ),
  );
  const jobIds = await Promise.all(jobs.map((job) => enqueueIngestJob(job)));
  await incrementUsageCounter(workspaceId, batch.spans.length);
  return {
    status: "accepted",
    jobId: jobIds[0],
    ...(jobIds.length > 1 ? { jobIds } : {}),
    spanCount: batch.spans.length,
    traceId: spansByTrace.size === 1 ? batch.spans[0]?.traceId : undefined,
  };
}

export async function ingestRoute(app: FastifyInstance) {
  app.post("/v1/ingest/spans", async (request, reply) => {
    const parsed = nativeIngestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid span batch", issues: parsed.error.issues });
    }

    const key = request.projectKey;
    if (!key?.projectId || !key.scopes.includes("ingest")) {
      return reply.code(401).send({ error: "Unauthorized: a project ingest key is required" });
    }

    const { workspaceId, projectId } = key;
    if (
      (parsed.data.projectId && parsed.data.projectId !== projectId) ||
      (parsed.data.workspaceId && parsed.data.workspaceId !== workspaceId)
    ) {
      return reply.code(403).send({ error: "API key belongs to a different project or workspace" });
    }
    try {
      return reply
        .code(202)
        .send(await queueBatch(workspaceId, projectId, parsed.data, key.project));
    } catch (error) {
      if (error instanceof SpanQuotaExceededError) {
        return reply.header("retry-after", String(error.retryAfterSeconds)).code(429).send({
          error: "Monthly span quota exceeded",
          limit: error.limit,
          used: error.used,
          retryAfterSeconds: error.retryAfterSeconds,
        });
      }
      if (error instanceof Error) {
        request.log.warn({ errorType: error.name }, "Ingest processing failed");
        return reply.code(503).send({ error: "Ingest is temporarily unavailable" });
      }
      throw error;
    }
  });

  // OTLP endpoint
  app.post("/v1/otlp/v1/traces", async (request, reply) => {
    const key = request.projectKey;
    if (!key?.projectId || !key.scopes.includes("ingest")) {
      return reply.code(403).send({ error: "Project ingest scope required" });
    }

    const contentType = request.headers["content-type"] ?? "";
    const isJson = contentType.includes("json");
    const isProtobuf =
      contentType.includes("protobuf") || contentType.includes("application/octet-stream");
    if (!isJson && !isProtobuf) {
      return reply.code(415).send({ error: "OTLP JSON or protobuf is required" });
    }

    let batch: IngestBatch;
    try {
      const otlp = isJson
        ? (request.body as OtlpBatch)
        : decodeOtlpProtobuf(request.body as Buffer);
      const traces = mapOtlpToNative(otlp);
      const parsed = ingestBatchSchema.safeParse({
        sdk: { name: isJson ? "otlp-json" : "otlp-protobuf", version: "1" },
        spans: traces.flatMap((trace) =>
          trace.spans.map((span) => ({
            ...span,
            traceId: trace.traceId,
            kind: "custom",
            status: span.status === "error" ? "error" : "ok",
            attributes: Array.isArray(span.attributes) ? {} : span.attributes,
          })),
        ),
      });
      if (!parsed.success) return reply.code(400).send({ error: "Invalid OTLP batch" });
      batch = parsed.data;
    } catch {
      return reply.code(400).send({ error: "Invalid OTLP batch" });
    }
    try {
      const result = await queueBatch(key.workspaceId, key.projectId, batch, key.project);
      return reply
        .code(202)
        .send({ ...result, traceCount: new Set(batch.spans.map((span) => span.traceId)).size });
    } catch (error) {
      if (error instanceof SpanQuotaExceededError) {
        return reply.header("retry-after", String(error.retryAfterSeconds)).code(429).send({
          error: "Monthly span quota exceeded",
          limit: error.limit,
          used: error.used,
          retryAfterSeconds: error.retryAfterSeconds,
        });
      }
      request.log.warn("OTLP ingest processing failed");
      return reply.code(503).send({ error: "Ingest is temporarily unavailable" });
    }
  });
}
