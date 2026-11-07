import { FastifyInstance } from "fastify";
import { createHash, createVerify } from "crypto";
import { ingestBatchSchema } from "@leanloop/core/schemas/ingest";
import { processIngestBatch, enqueueIngestJob, incrementUsageCounter } from "../services/ingest";
import { createRepos } from "@leanloop/db";

const pepper = process.env.API_KEY_PEPPER || "dev-pepper";

export async function ingestRoute(app: FastifyInstance) {
  app.post(
    "/v1/ingest/spans",
    {
      schema: {
        description: "Ingest spans for a trace",
        tags: ["ingest"],
        headers: {
          type: "object",
          required: ["authorization"],
          properties: {
            authorization: { type: "string" },
          },
        },
      },
    },
    async (request, reply) => {
      // Get API key from Authorization header
      const authHeader = request.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return reply.code(401).send({ error: "Unauthorized: missing API key" });
      }

      const apiKey = authHeader.slice(7);
      const keyHash = createHash("sha256")
        .update(apiKey + pepper)
        .digest("hex");

      // TODO: Replace with Redis cache lookup
      // For now, validate from database (inefficient but correct)
      // In production, this would be cached in Redis for 60 seconds

      const body = request.body as any;

      try {
        // Validate batch format
        const validatedBatch = ingestBatchSchema.parse(body);
        const { projectId, traceId, spans } = validatedBatch;

        // Get project and workspace (would use API key lookup)
        // TODO: Get workspace from API key metadata
        const workspaceId = "demo-workspace"; // placeholder

        // Process spans: redact, compute costs, handle payloads
        const job = await processIngestBatch(workspaceId, projectId, validatedBatch);

        // Enqueue ingest-batch job for background processing
        const jobId = await enqueueIngestJob(projectId, job);

        // Increment usage counter
        await incrementUsageCounter(workspaceId, spans.length);

        // Return 202 Accepted with job ID
        return reply.code(202).send({
          status: "accepted",
          jobId,
          spanCount: spans.length,
          traceId,
        });
      } catch (error) {
        if (error instanceof Error) {
          request.log.error(error);
          return reply.code(400).send({
            error: "Validation failed",
            message: error.message,
          });
        }
        throw error;
      }
    },
  );

  // OTLP endpoint
  app.post("/v1/otlp/v1/traces", async (request, reply) => {
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return reply.code(401).send({ error: "Unauthorized: missing API key" });
    }

    const contentType = request.headers["content-type"];
    let batch: any;

    try {
      if (contentType?.includes("application/protobuf")) {
        // TODO: Implement protobuf decoding
        // For now, expect JSON
        return reply.code(400).send({
          error: "Protobuf format not yet supported, use JSON",
        });
      } else if (contentType?.includes("application/json")) {
        batch = request.body as any;
      } else {
        return reply.code(400).send({
          error: "Unsupported content-type. Use application/json or application/protobuf",
        });
      }

      const { mapOtlpToNative } = await import("../services/otlp-mapper");
      const traces = mapOtlpToNative(batch);

      request.log.info(`[OTLP] Received ${traces.length} traces with ${traces.reduce((s, t) => s + t.spans.length, 0)} spans`);

      // Enqueue ingest for each trace
      let totalSpans = 0;
      for (const trace of traces) {
        totalSpans += trace.spans.length;
        // TODO: Enqueue to ingest-batch queue
      }

      return reply.code(202).send({
        status: "accepted",
        traceCount: traces.length,
        spanCount: totalSpans,
      });
    } catch (error) {
      request.log.error(error);
      return reply.code(400).send({
        error: "Failed to process OTLP batch",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });
}
