export type JudgeVerdict = "A" | "B" | "tie" | "invalid";
export type JudgeOutcome = "win" | "loss" | "tie" | "invalid";

export interface PairwiseInput {
  taskPrompt: string;
  originalOutput: string;
  candidateOutput: string;
  /** Deterministic seed, usually a trace id and experiment id. */
  seed: string;
  nonInferiorityMargin?: number;
}

export interface PairwisePresentation {
  candidateIsA: boolean;
  a: string;
  b: string;
  prompt: string;
}

function hashSeed(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Randomize which side is shown first. The mapping is deterministic for a
 * given seed, so a judge result can always be audited back to the right output.
 */
export function presentPair(input: PairwiseInput): PairwisePresentation {
  const candidateIsA = hashSeed(input.seed) % 2 === 0;
  const a = candidateIsA ? input.candidateOutput : input.originalOutput;
  const b = candidateIsA ? input.originalOutput : input.candidateOutput;
  const margin = input.nonInferiorityMargin ?? 0;
  const prompt = [
    "You are judging two answers to the same task.",
    "Decide if answer A is at least as good as answer B.",
    `Treat a quality drop larger than ${margin} as a failure.`,
    "Reply with exactly one word: A, B, or tie.",
    "",
    "<task>",
    input.taskPrompt,
    "</task>",
    "",
    "<answer_a>",
    a,
    "</answer_a>",
    "",
    "<answer_b>",
    b,
    "</answer_b>",
  ].join("\n");
  return { candidateIsA, a, b, prompt };
}

/** Accept only the documented enum. Anything else is invalid, never a guess. */
export function parseJudgeVerdict(raw: string): JudgeVerdict {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[.,;:!]+$/, "");
  if (cleaned === "a") return "A";
  if (cleaned === "b") return "B";
  if (cleaned === "tie") return "tie";
  const firstWord = cleaned.split(/\s+/)[0];
  if (firstWord === "a") return "A";
  if (firstWord === "b") return "B";
  if (firstWord === "tie") return "tie";
  return "invalid";
}

export function toOutcome(verdict: JudgeVerdict, candidateIsA: boolean): JudgeOutcome {
  if (verdict === "tie") return "tie";
  if (verdict === "invalid") return "invalid";
  if (verdict === "A") return candidateIsA ? "win" : "loss";
  return candidateIsA ? "loss" : "win";
}
