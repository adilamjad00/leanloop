import { createHash } from "node:crypto";
import { getModelInfo } from "@leanloop/core";
import { replayBaselineLimit, replayRecipeSchema } from "@leanloop/core/schemas/replay";
import { createRepos } from "@leanloop/db";
import { applyRecipe } from "@leanloop/replay";
import type { Job } from "bullmq";
import { z } from "zod";
import { compareReplayOutputs } from "../services/replay-comparison";

export interface ReplayJob {
  workspaceId: string;
  projectId: string;
  experimentId: string;
  traceId: string;
  spanId: string;
  prompt: string;
}

const baselineModel = "gpt-4o";
const knownProviderCodes = new Set([
  "insufficient_quota",
  "rate_limit_exceeded",
  "model_not_found",
  "invalid_api_key",
  "unsupported_parameter",
  "unsupported_value",
  "context_length_exceeded",
]);

class ReplayProviderError extends Error {}
const completionSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({ content: z.string() }),
        finish_reason: z.string(),
      }),
    )
    .nonempty(),
  usage: z.object({
    prompt_tokens: z.number().int().nonnegative(),
    completion_tokens: z.number().int().nonnegative(),
  }),
});

function getProvider() {
  const testOrigin = process.env.REPLAY_TEST_ORIGIN;
  if (testOrigin && process.env.NODE_ENV !== "production") {
    const url = new URL(testOrigin);
    if (
      url.protocol === "http:" &&
      url.hostname === "127.0.0.1" &&
      !url.username &&
      !url.password
    ) {
      return { endpoint: new URL("/v1/chat/completions", url).href, test: true, key: undefined };
    }
    throw new Error("Invalid replay test origin");
  }
  const key = process.env.REPLAY_OPENAI_API_KEY;
  if (!key) throw new Error("Replay provider is not configured");
  return { endpoint: "https://api.openai.com/v1/chat/completions", test: false, key };
}

async function complete(
  provider: ReturnType<typeof getProvider>,
  model: string,
  prompt: string,
  outputLimit: number,
) {
  const start = performance.now();
  const response = await fetch(provider.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(provider.key ? { Authorization: `Bearer ${provider.key}` } : {}),
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0,
      max_completion_tokens: outputLimit,
      store: false,
    }),
    redirect: "error",
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { code?: string } } | null;
    const code = body?.error?.code;
    const detail = code && knownProviderCodes.has(code) ? ` (${code})` : "";
    throw new ReplayProviderError(`Replay provider returned HTTP ${response.status}${detail}`);
  }
  const parsed = completionSchema.parse(await response.json());
  const choice = parsed.choices[0];
  if (!choice) throw new Error("Replay provider returned no choices");
  const { usage } = parsed;
  const price = getModelInfo(model);
  if (!price) throw new Error("Replay model pricing is unavailable");
  return {
    text: choice.message.content.trim(),
    finished: choice.finish_reason === "stop",
    cost: (usage.prompt_tokens * price.input + usage.completion_tokens * price.output) / 1_000_000,
    elapsed: Math.round(performance.now() - start),
  };
}

export async function replayProcessor(job: Job<ReplayJob>) {
  const { workspaceId, projectId, experimentId, traceId, spanId, prompt } = job.data;
  const repos = createRepos({ workspaceId });
  const experiment = await repos.updateReplayStatus(experimentId, projectId, "queued", "running");
  if (!experiment) {
    // A restarted job must not repeat provider calls that may already have been billed.
    if (job.attemptsStarted > 1) {
      await repos.updateReplayStatus(experimentId, projectId, "running", "failed");
    }
    return;
  }

  try {
    if (workspaceId !== process.env.REPLAY_WORKSPACE_ID) {
      throw new Error("Replay is disabled for this workspace");
    }
    const provider = getProvider();
    const recipe = replayRecipeSchema.parse(experiment.fixRecipe);
    // Apply every supported recipe through the shared pure transform, so model
    // swaps, output caps and the other fix types share one implementation.
    const baselineRequest = {
      model: recipe.type === "swap_model" ? recipe.from : recipe.model,
      messages: [{ role: "user", content: prompt }],
    };
    const coreRecipe =
      recipe.type === "swap_model"
        ? ({ type: "swap_model", spanName: "replay", from: recipe.from, to: recipe.to } as const)
        : ({
            type: "cap_output_tokens",
            spanName: "replay",
            maxTokens: recipe.maxTokens,
          } as const);
    const candidateRequest = applyRecipe(baselineRequest, coreRecipe).request;
    const candidateModel = candidateRequest.model;
    const candidateLimit = candidateRequest.max_tokens ?? replayBaselineLimit;
    const baselinePrice = getModelInfo(baselineModel);
    const candidatePrice = getModelInfo(candidateModel);
    if (!baselinePrice || !candidatePrice) throw new Error("Replay model pricing is unavailable");

    const promptBound = Buffer.byteLength(prompt, "utf8") + 64;
    const maximumEstimatedCost =
      (promptBound * (baselinePrice.input + candidatePrice.input) +
        replayBaselineLimit * baselinePrice.output +
        candidateLimit * candidatePrice.output) /
      1_000_000;
    if (maximumEstimatedCost > Number(experiment.budgetUsd)) {
      await repos.updateReplayStatus(experimentId, projectId, "running", "aborted_budget");
      return;
    }

    const baseline = await complete(provider, baselineModel, prompt, replayBaselineLimit);
    const candidate = await complete(provider, candidateModel, prompt, candidateLimit);
    const { outcome, reason } = compareReplayOutputs(
      baseline,
      candidate,
      experiment.judgeModel === "JSON equivalence" ? "json" : "text",
    );
    const match = outcome === "match";
    const different = outcome === "different";
    const verdict = different
      ? "fail"
      : match && candidate.cost < baseline.cost
        ? "pass"
        : "inconclusive";
    const hash = (text: string) => `sha256:${createHash("sha256").update(text).digest("hex")}`;
    await repos.finishReplay(
      experimentId,
      projectId,
      {
        verdict,
        originalCostUsd: baseline.cost.toFixed(6),
        candidateCostUsd: candidate.cost.toFixed(6),
        win: 0,
        tie: match ? 1 : 0,
        loss: different ? 1 : 0,
        deterministicFail: different ? 1 : 0,
        latencyDeltaMsP50: candidate.elapsed - baseline.elapsed,
      },
      {
        traceId,
        spanId,
        originalOutputRef: hash(baseline.text),
        candidateOutputRef: hash(candidate.text),
        originalCostUsd: baseline.cost.toFixed(6),
        candidateCostUsd: candidate.cost.toFixed(6),
        deterministicResult: outcome === "inconclusive" ? "na" : match ? "pass" : "fail",
        judgeResult: outcome === "inconclusive" ? "error" : match ? "tie" : "original",
        judgeReason: (provider.test ? "Test provider. " : "") + reason,
      },
    );
    await job.updateProgress(100);
  } catch (error) {
    await repos.updateReplayStatus(experimentId, projectId, "running", "failed");
    if (error instanceof ReplayProviderError) throw error;
    throw new Error("Replay could not complete. Check provider configuration and connectivity.");
  }
}
