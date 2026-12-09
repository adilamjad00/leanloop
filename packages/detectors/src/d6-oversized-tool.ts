import type { DetectorHit, TraceGraph } from "@leanloop/core";

export const id = "D6_OVERSIZED_TOOL_RESULT";
export const version = "1.0.0";

export interface D6Config {
  maxResultTokens: number;
  outputRatioThreshold: number;
  minWasteCostUsd: number;
  inputPricePerMToken: number;
}

export const defaultConfig: D6Config = {
  maxResultTokens: 4000,
  outputRatioThreshold: 0.05,
  minWasteCostUsd: 0.01,
  inputPricePerMToken: 3,
};

export function detect(trace: TraceGraph, config: D6Config = defaultConfig): DetectorHit[] {
  const hits: DetectorHit[] = [];

  // Find tool/retrieval spans with oversized results
  for (let i = 0; i < trace.spans.length; i++) {
    const span = trace.spans[i];
    if (!span) continue;

    if ((span.kind !== "tool" && span.kind !== "retrieval") || !span.resultTokens) continue;
    if (span.resultTokens <= config.maxResultTokens) continue;

    // Find next LLM span
    const nextLlmSpan = trace.spans.find((s, idx) => idx > i && s.kind === "llm");
    if (!nextLlmSpan) continue;

    // Check if next LLM output is small relative to result
    const outputTokens = nextLlmSpan.outputTokens || 100;
    const ratio = outputTokens / span.resultTokens;

    if (ratio > config.outputRatioThreshold) continue;

    // Calculate waste: excess tokens times input price, times number of future LLM spans using it
    const excessTokens = span.resultTokens - config.maxResultTokens;

    // Count how many LLM spans after this tool use the result in context
    let futureSpansUsingResult = 0;
    for (let j = i + 1; j < trace.spans.length; j++) {
      const s = trace.spans[j];
      if (!s) continue;
      if (s.kind === "llm") {
        futureSpansUsingResult++;
      }
    }

    const wastedTokens = excessTokens * futureSpansUsingResult;
    const wastedCost = (wastedTokens / 1_000_000) * config.inputPricePerMToken;

    if (wastedCost >= config.minWasteCostUsd) {
      hits.push({
        detectorId: id,
        fingerprint: `${id}|${span.name}`,
        severity: excessTokens > 8000 ? "high" : "medium",
        wastedCostUsd: wastedCost,
        wastedTokens,
        evidenceSpanIds: [span.spanId, nextLlmSpan.spanId],
        details: {
          toolName: span.name,
          resultTokens: span.resultTokens,
          excessTokens,
          futureSpansUsingResult,
        },
        fixRecipe: {
          type: "trim_tool_result",
          toolName: span.name,
          maxTokens: config.maxResultTokens,
        },
      });
    }
  }

  return hits;
}
