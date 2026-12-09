import { isDeepStrictEqual } from "node:util";

interface ReplayOutput {
  text: string;
  finished: boolean;
}

function parseComparableJson(text: string): unknown {
  return JSON.parse(text, (_key: string, value: unknown) => {
    if (
      typeof value === "number" &&
      (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))
    ) {
      throw new Error("JSON number exceeds safe comparison precision");
    }
    return value;
  }) as unknown;
}

export function compareReplayOutputs(
  baseline: ReplayOutput,
  candidate: ReplayOutput,
  mode: "text" | "json",
): { outcome: "match" | "different" | "inconclusive"; reason: string } {
  if (!baseline.finished || !baseline.text.trim()) {
    return { outcome: "inconclusive", reason: "The baseline response was empty or incomplete." };
  }
  if (!candidate.finished || !candidate.text.trim()) {
    return { outcome: "different", reason: "The candidate response was empty or incomplete." };
  }
  if (mode === "text") {
    return baseline.text.trim() === candidate.text.trim()
      ? {
          outcome: "match",
          reason: "Both completed responses matched exactly after trimming whitespace.",
        }
      : { outcome: "different", reason: "The completed responses differed." };
  }

  try {
    return isDeepStrictEqual(
      parseComparableJson(baseline.text),
      parseComparableJson(candidate.text),
    )
      ? { outcome: "match", reason: "Both JSON responses contained equivalent values." }
      : { outcome: "different", reason: "The JSON responses contained different values." };
  } catch {
    return {
      outcome: "inconclusive",
      reason: "At least one response could not be compared as JSON.",
    };
  }
}
