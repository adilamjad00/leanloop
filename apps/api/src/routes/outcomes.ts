import { FastifyInstance } from "fastify";
import { z } from "zod";

const outcomeEventSchema = z.object({
  traceId: z.string().optional(),
  externalTaskId: z.string().optional(),
  outcome: z.enum(["success", "failure"]),
  score: z.number().optional(),
  reason: z.string().optional(),
});

export async function outcomesRoute(app: FastifyInstance) {
  app.post(
    "/v1/outcomes",
    {
      schema: {
        description: "Report task outcome (late binding)",
        tags: ["outcomes"],
        headers: {
          type: "object",
          required: ["authorization"],
          properties: {
            authorization: { type: "string" },
          },
        },
        body: {
          type: "object",
          required: ["outcome"],
          properties: {
            traceId: { type: "string" },
            externalTaskId: { type: "string" },
            outcome: { type: "string", enum: ["success", "failure"] },
            score: { type: "number" },
            reason: { type: "string" },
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

      const body = request.body as any;

      try {
        // Validate
        const validated = outcomeEventSchema.parse(body);

        if (!validated.traceId && !validated.externalTaskId) {
          return reply.code(400).send({
            error: "Must provide either traceId or externalTaskId",
          });
        }

        // TODO: Get workspaceId and projectId from API key
        const workspaceId = "demo-workspace";
        const projectId = "demo-project";

        // TODO: Store outcome event
        // TODO: Fetch trace by traceId or externalTaskId
        // TODO: Update trace.outcome and trace.outcomeSource
        // TODO: Mark cpst_daily as dirty to trigger rollup re-run

        return reply.code(202).send({
          status: "accepted",
          message: "Outcome recorded, traces will be re-analyzed",
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            error: "Validation failed",
            details: error.errors,
          });
        }
        throw error;
      }
    },
  );

  // Outcome rules for automatic outcome detection
  app.get("/v1/outcomes/rules", async (request, reply) => {
    // TODO: Get project's outcome rules
    return {
      rules: [],
    };
  });

  app.post("/v1/outcomes/rules", async (request, reply) => {
    // TODO: Create outcome rule (webhook, regex, json schema)
    return reply.code(201).send({
      ruleId: "rule-1",
    });
  });
}
