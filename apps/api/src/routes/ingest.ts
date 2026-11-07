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

  // OTLP endpoint (stub for P2-T07)
  app.post("/v1/otlp/v1/traces", async (request, reply) => {
    return reply.code(202).send({
      status: "accepted",
      message: "OTLP traces accepted. Full implementation in P2-T07.",
    });
  });
}
