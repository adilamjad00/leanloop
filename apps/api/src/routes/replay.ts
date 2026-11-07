import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { Type } from "@sinclair/typebox";
import { createRepos } from "@leanloop/db";

const createExperimentSchema = Type.Object({
  projectId: Type.String({ format: "uuid" }),
  findingId: Type.Optional(Type.String({ format: "uuid" })),
  fixRecipe: Type.Object({}),
  sampleSize: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
  judgeModel: Type.Optional(Type.String()),
  budgetUsd: Type.Optional(Type.String()),
});

const experimentResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  projectId: Type.String({ format: "uuid" }),
  findingId: Type.Optional(Type.String({ format: "uuid" })),
  fixRecipe: Type.Object({}),
  sampleSize: Type.Integer(),
  status: Type.String(),
  verdict: Type.Optional(Type.String()),
  originalCostUsd: Type.Optional(Type.String()),
  candidateCostUsd: Type.Optional(Type.String()),
  win: Type.Integer(),
  tie: Type.Integer(),
  loss: Type.Integer(),
  createdAt: Type.String({ format: "date-time" }),
});

export const replayPlugin: FastifyPluginAsyncTypebox = async (fastify) => {
  // POST /v1/replay/experiments - Create a new replay experiment
  fastify.post(
    "/v1/replay/experiments",
    {
      schema: {
        body: createExperimentSchema,
        response: {
          202: experimentResponseSchema,
          400: Type.Object({ error: Type.String() }),
          404: Type.Object({ error: Type.String() }),
        },
      },
    },
    async (request, reply) => {
      const workspaceId = request.workspaceId;
      const userId = request.userId;

      if (!workspaceId || !userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { projectId, findingId, fixRecipe, sampleSize = 10, judgeModel = "claude-3-sonnet", budgetUsd = "5" } = request.body;

      const repos = createRepos({ workspaceId });

      // Verify project exists
      const project = await repos.getProject(projectId);
      if (!project) {
        return reply.code(404).send({ error: "Project not found" });
      }

      // Create experiment
      const experiment = await repos.createReplayExperiment({
        projectId,
        findingId,
        fixRecipe,
        sampleSize,
        judgeModel,
        budgetUsd,
        status: "queued",
        createdBy: userId,
      });

      // Enqueue job
      await fastify.queues.replay.add(
        `replay-${experiment.id}`,
        {
          workspaceId,
          projectId,
          experimentId: experiment.id,
          fixRecipe,
        },
        { attempts: 3 },
      );

      return reply.code(202).send(experiment);
    },
  );

  // GET /v1/replay/experiments - List replay experiments for a project
  fastify.get(
    "/v1/replay/experiments",
    {
      schema: {
        querystring: Type.Object({
          projectId: Type.String({ format: "uuid" }),
        }),
        response: {
          200: Type.Array(experimentResponseSchema),
          404: Type.Object({ error: Type.String() }),
        },
      },
    },
    async (request, reply) => {
      const workspaceId = request.workspaceId;

      if (!workspaceId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { projectId } = request.query as { projectId: string };

      const repos = createRepos({ workspaceId });

      // Verify project exists
      const project = await repos.getProject(projectId);
      if (!project) {
        return reply.code(404).send({ error: "Project not found" });
      }

      // List experiments
      const experiments = await repos.listReplayExperiments(projectId);

      return reply.send(experiments);
    },
  );

  // GET /v1/replay/experiments/:experimentId - Get a specific replay experiment
  fastify.get(
    "/v1/replay/experiments/:experimentId",
    {
      schema: {
        params: Type.Object({
          experimentId: Type.String({ format: "uuid" }),
        }),
        querystring: Type.Object({
          projectId: Type.String({ format: "uuid" }),
        }),
        response: {
          200: experimentResponseSchema,
          404: Type.Object({ error: Type.String() }),
        },
      },
    },
    async (request, reply) => {
      const workspaceId = request.workspaceId;

      if (!workspaceId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { experimentId } = request.params as { experimentId: string };
      const { projectId } = request.query as { projectId: string };

      const repos = createRepos({ workspaceId });

      // Verify project exists
      const project = await repos.getProject(projectId);
      if (!project) {
        return reply.code(404).send({ error: "Project not found" });
      }

      // Get experiment
      const experiment = await repos.getReplayExperiment(experimentId, projectId);
      if (!experiment) {
        return reply.code(404).send({ error: "Experiment not found" });
      }

      return reply.send(experiment);
    },
  );
};
