import { createRepos } from "@leanloop/db";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

const outcomeEventSchema = z.object({
  traceId: z.string().optional(),
  externalTaskId: z.string().optional(),
  outcome: z.enum(["success", "failure"]),
  score: z.number().min(-9.999).max(9.999).optional(),
  reason: z.string().optional(),
});

const ruleInput = z.object({
  taskType: z.string().trim().min(1).max(128).optional(),
  rule: z.object({
    type: z.literal("contains"),
    value: z.string().trim().min(1).max(128),
  }),
  outcomeOnMatch: z.enum(["success", "failure"]),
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
      const key = request.projectKey;
      if (!key?.projectId || !key.scopes.includes("ingest")) {
        return reply.code(401).send({ error: "Project ingest key required" });
      }

      const body = request.body as Record<string, unknown>;

      try {
        // Validate
        const validated = outcomeEventSchema.parse(body);

        if (!validated.traceId && !validated.externalTaskId) {
          return reply.code(400).send({
            error: "Must provide either traceId or externalTaskId",
          });
        }

        const outcome = await createRepos({ workspaceId: key.workspaceId }).applyOutcomeEvent(
          key.projectId,
          { ...validated, score: validated.score?.toFixed(3) },
        );
        if (!outcome) return reply.code(404).send({ error: "Trace not found in this project" });

        return reply.code(202).send({
          status: "accepted",
          ...outcome,
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            error: "Validation failed",
            details: error.issues,
          });
        }
        throw error;
      }
    },
  );

  app.get("/v1/outcomes/rules", async (request, reply) => {
    const key = request.projectKey;
    if (!key?.projectId || !key.scopes.some((scope) => scope === "ingest" || scope === "read")) {
      return reply.code(403).send({ error: "Project access required" });
    }
    return {
      rules: await createRepos({ workspaceId: key.workspaceId }).listOutcomeRules(key.projectId),
    };
  });

  app.post("/v1/outcomes/rules", async (request, reply) => {
    const key = request.projectKey;
    if (!key?.projectId || !key.scopes.includes("ingest")) {
      return reply.code(403).send({ error: "Project ingest key required" });
    }
    const input = ruleInput.safeParse(request.body);
    if (!input.success) return reply.code(400).send({ error: "Invalid outcome rule" });
    const rule = await createRepos({ workspaceId: key.workspaceId }).createOutcomeRule({
      ...input.data,
      projectId: key.projectId,
    });
    return reply.code(201).send(rule);
  });

  app.put("/v1/outcomes/rules/:id", async (request, reply) => {
    const key = request.projectKey;
    if (!key?.projectId || !key.scopes.includes("ingest")) {
      return reply.code(403).send({ error: "Project ingest key required" });
    }
    const params = z.object({ id: z.guid() }).safeParse(request.params);
    const input = ruleInput.safeParse(request.body);
    if (!params.success || !input.success)
      return reply.code(400).send({ error: "Invalid outcome rule" });
    const rule = await createRepos({ workspaceId: key.workspaceId }).updateOutcomeRule(
      key.projectId,
      params.data.id,
      input.data,
    );
    return rule ?? reply.code(404).send({ error: "Rule not found" });
  });

  app.delete("/v1/outcomes/rules/:id", async (request, reply) => {
    const key = request.projectKey;
    if (!key?.projectId || !key.scopes.includes("ingest")) {
      return reply.code(403).send({ error: "Project ingest key required" });
    }
    const input = z.object({ id: z.guid() }).safeParse(request.params);
    if (!input.success) return reply.code(400).send({ error: "Invalid rule ID" });
    const deleted = await createRepos({ workspaceId: key.workspaceId }).deleteOutcomeRule(
      key.projectId,
      input.data.id,
    );
    return deleted ? reply.code(204).send() : reply.code(404).send({ error: "Rule not found" });
  });
}
