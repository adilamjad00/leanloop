import { createHash } from "node:crypto";
import { replayCandidateLimit, replayComparisonSchema } from "@leanloop/core/schemas/replay";
import { createRepos, findWorkspaceSession } from "@leanloop/db";
import { Queue } from "bullmq";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";

const createInput = z.object({
  projectId: z.guid(),
  traceId: z.string().min(1).max(256),
  spanId: z.string().min(1).max(256),
  prompt: z.string().trim().min(1).max(2000),
  budgetUsd: z.coerce.number().min(0.000001).max(1),
  recipe: z.enum(["swap_model", "cap_output_tokens"]).default("swap_model"),
  comparison: replayComparisonSchema.default("text"),
  maxOutputTokens: z.coerce.number().pipe(replayCandidateLimit).optional(),
});
const projectInput = z.object({ projectId: z.guid() });
const experimentInput = z.object({ experimentId: z.guid() });

async function getSession(request: FastifyRequest) {
  const token = request.headers.authorization?.slice(7);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return findWorkspaceSession(createHash("sha256").update(token).digest("hex"));
}

export async function replayPlugin(app: FastifyInstance) {
  let queue: Queue | undefined;
  app.addHook("onClose", async () => {
    await queue?.close();
  });

  app.post("/v1/replay/experiments", async (request, reply) => {
    const session = await getSession(request);
    if (!session) return reply.code(401).send({ error: "Sign in to start a replay" });
    if (!["owner", "admin"].includes(session.role)) {
      return reply.code(403).send({ error: "Workspace administrator access is required" });
    }
    if (session.workspaceId !== process.env.REPLAY_WORKSPACE_ID) {
      return reply.code(403).send({ error: "Replay is disabled for this workspace" });
    }
    const input = createInput.safeParse(request.body);
    if (!input.success)
      return reply.code(400).send({ error: "Enter a project, trace, span, prompt, and budget" });
    const { projectId, traceId, spanId, prompt, budgetUsd, recipe, comparison, maxOutputTokens } =
      input.data;
    if (recipe === "cap_output_tokens" && maxOutputTokens === undefined) {
      return reply.code(400).send({ error: "Set a candidate token cap between 16 and 255" });
    }
    const repos = createRepos({ workspaceId: session.workspaceId });
    if (!(await repos.getProject(projectId)))
      return reply.code(404).send({ error: "Project not found" });
    const span = (await repos.getSpans(traceId, projectId)).find((row) => row.spanId === spanId);
    if (span?.kind !== "llm" || span.model !== "gpt-4o") {
      return reply.code(422).send({ error: "Select a GPT-4o model span for this replay" });
    }

    const replay = await repos.createReplayExperiment({
      projectId,
      fixRecipe:
        recipe === "cap_output_tokens"
          ? {
              type: recipe,
              model: "gpt-4o",
              maxTokens: maxOutputTokens,
              summary: "Limit the candidate GPT-4o response length.",
            }
          : {
              type: recipe,
              from: "gpt-4o",
              to: "gpt-4o-mini",
              summary: "Compare GPT-4o with GPT-4o mini on the supplied prompt.",
            },
      sampleSize: 1,
      judgeModel: comparison === "json" ? "JSON equivalence" : "Exact text match",
      budgetUsd: budgetUsd.toFixed(6),
      createdBy: session.userId,
    });
    if (!replay) return reply.code(500).send({ error: "Could not create experiment" });

    try {
      const redis = new URL(process.env.REDIS_URL || "redis://localhost:6379");
      queue ??= new Queue("replay", {
        connection: {
          host: redis.hostname,
          port: Number(redis.port || 6379),
          username: redis.username ? decodeURIComponent(redis.username) : undefined,
          password: redis.password ? decodeURIComponent(redis.password) : undefined,
          db: Number(redis.pathname.slice(1) || 0),
          tls: redis.protocol === "rediss:" ? {} : undefined,
          enableOfflineQueue: false,
          maxRetriesPerRequest: 1,
        },
      });
      await queue.waitUntilReady();
      await queue.add(
        "compare-text",
        {
          projectId,
          traceId,
          spanId,
          prompt,
          experimentId: replay.id,
          workspaceId: session.workspaceId,
        },
        { jobId: replay.id, removeOnComplete: true, removeOnFail: true },
      );
    } catch {
      await repos.updateReplayStatus(replay.id, projectId, "queued", "failed");
      return reply.code(503).send({ error: "Could not queue the replay" });
    }
    return reply.code(202).send({ id: replay.id, status: replay.status });
  });

  app.get("/v1/replay/experiments", async (request, reply) => {
    const session = await getSession(request);
    if (!session) return reply.code(401).send({ error: "Sign in to view replays" });
    const input = projectInput.safeParse(request.query);
    if (!input.success) return reply.code(400).send({ error: "Project ID required" });
    const repos = createRepos({ workspaceId: session.workspaceId });
    if (!(await repos.getProject(input.data.projectId))) {
      return reply.code(404).send({ error: "Project not found" });
    }
    return repos.listReplayExperiments(input.data.projectId);
  });

  app.get("/v1/replay/experiments/:experimentId", async (request, reply) => {
    const session = await getSession(request);
    if (!session) return reply.code(401).send({ error: "Sign in to view replays" });
    const project = projectInput.safeParse(request.query);
    const experiment = experimentInput.safeParse(request.params);
    if (!project.success || !experiment.success) {
      return reply.code(400).send({ error: "Project and experiment IDs are required" });
    }
    const repos = createRepos({ workspaceId: session.workspaceId });
    const result = await repos.getReplayExperiment(
      experiment.data.experimentId,
      project.data.projectId,
    );
    if (!result) return reply.code(404).send({ error: "Experiment not found" });
    return result;
  });
}
