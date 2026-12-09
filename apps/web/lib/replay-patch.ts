import { replayRecipeSchema } from "@leanloop/core/schemas/replay";
import type { getReplayExperiment } from "./data";

export function getReplayPatch(
  detail: NonNullable<Awaited<ReturnType<typeof getReplayExperiment>>>,
) {
  const { experiment, pairs } = detail;
  const recipe = replayRecipeSchema.safeParse(experiment.fixRecipe);
  const pair = pairs[0];
  if (
    experiment.status !== "completed" ||
    experiment.verdict !== "pass" ||
    !recipe.success ||
    pair?.deterministicResult !== "pass" ||
    !pair.originalOutputRef?.startsWith("sha256:") ||
    !pair.candidateOutputRef?.startsWith("sha256:")
  ) {
    return null;
  }

  const change =
    recipe.data.type === "swap_model"
      ? {
          before: 'model: "gpt-4o"',
          after: 'model: "gpt-4o-mini"',
          setting: "model",
          value: '"gpt-4o-mini"',
        }
      : {
          before: "max_completion_tokens: 256",
          after: `max_completion_tokens: ${recipe.data.maxTokens}`,
          setting: "max_completion_tokens",
          value: String(recipe.data.maxTokens),
        };
  const testProvider = pair.judgeReason?.startsWith("Test provider.");
  return [
    "# LeanLoop replay patch",
    "",
    `- Experiment ID: ${experiment.id}`,
    `- Evidence: [source trace](/dashboard/traces/${encodeURIComponent(pair.traceId)})`,
    `- Comparison: ${experiment.judgeModel === "JSON equivalence" ? "JSON equivalence" : "Exact text match"}`,
    "- Verdict: pass on one supplied prompt.",
    `- Estimated cost: $${pair.originalCostUsd} baseline, $${pair.candidateCostUsd} candidate.`,
    ...(testProvider
      ? ["- Provider: local test fixture. Validate with a live provider before applying."]
      : []),
    "",
    "## Change the OpenAI Chat Completions request",
    "",
    "```diff",
    `- ${change.before}`,
    `+ ${change.after}`,
    "```",
    "",
    `For Python SDK calls, set \`${change.setting}=${change.value}\`.`,
    "",
  ].join("\n");
}
