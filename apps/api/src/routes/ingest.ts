import { FastifyInstance } from "fastify";
import { z } from "zod";

const ingestSpanSchema = z.object({
  projectId: z.string().uuid(),
  traceId: z.string(),
  spans: z.array(z.object({})),
});

export async function ingestRoute(app: FastifyInstance) {
  app.post<{ Body: z.infer<typeof ingestSpanSchema> }>(
    "/v1/ingest/spans",
    {
      schema: {
        description: "Ingest spans for a trace",
        tags: ["ingest"],
        body: {
          type: "object",
          required: ["projectId", "traceId", "spans"],
          properties: {
            projectId: { type: "string" },
            traceId: { type: "string" },
            spans: { type: "array" },
          },
        },
      },
    },
    async (request, reply) => {
      const { projectId, traceId, spans } = request.body;

      try {
        // TODO: Validate input with Zod
        // TODO: Apply redaction rules
        // TODO: Compute hashes
        // TODO: Enqueue ingest-batch job
        // TODO: Increment usage counter

        return reply.code(202).send({
          status: "accepted",
          message: `Ingesting ${spans.length} spans`,
        });
      } catch (error) {
        throw error;
      }
    },
  );

  // OTLP endpoint (stub)
  app.post("/v1/otlp/v1/traces", async (request, reply) => {
    return reply.code(202).send({
      status: "accepted",
    });
  });
}
