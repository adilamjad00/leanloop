import type { SpanNode } from "../types/trace.js";
import { getModelInfo, normalizeModelId } from "./normalize.js";

export interface CostResult {
  costUsd: number | null;
  source: string;
}

export function computeCost(span: SpanNode, at?: Date): CostResult {
  // If cost is already computed and provided, return it
  if (span.costUsd !== null && span.costUsd !== undefined) {
    return { costUsd: span.costUsd, source: "provided" };
  }

  // Only compute cost for LLM spans
  if (span.kind !== "llm") {
    return { costUsd: 0, source: "non-llm" };
  }

  // Normalize the model ID
  const normalizedId = normalizeModelId(span.model);
  if (!normalizedId) {
    return { costUsd: null, source: "unknown" };
  }

  // Get model pricing information
  const modelInfo = getModelInfo(normalizedId);
  if (!modelInfo) {
    return { costUsd: null, source: "unknown" };
  }

  // Check if pricing is effective at the given time
  const effectiveTime = at ? new Date(at) : new Date(span.startTime);
  const effectiveFromTime = new Date(modelInfo.effectiveFrom);

  if (effectiveTime < effectiveFromTime) {
    return { costUsd: null, source: "not-effective" };
  }

  // Calculate input cost
  let inputCost = 0;
  if (span.inputTokens !== undefined && span.inputTokens > 0) {
    // Standard input tokens
    inputCost = (span.inputTokens / 1_000_000) * modelInfo.input;

    // Add cache write cost if applicable
    if (span.cacheWriteTokens !== undefined && span.cacheWriteTokens > 0) {
      inputCost += (span.cacheWriteTokens / 1_000_000) * modelInfo.cacheWrite;
    }

    // Subtract cache read savings
    if (span.cacheReadTokens !== undefined && span.cacheReadTokens > 0) {
      const cacheReadCost = (span.cacheReadTokens / 1_000_000) * modelInfo.cacheRead;
      inputCost += cacheReadCost;
    }
  }

  // Calculate output cost
  let outputCost = 0;
  if (span.outputTokens !== undefined && span.outputTokens > 0) {
    outputCost = (span.outputTokens / 1_000_000) * modelInfo.output;
  }

  // Add reasoning token cost (OpenAI o1/o3)
  let reasoningCost = 0;
  if (span.reasoningTokens !== undefined && span.reasoningTokens > 0) {
    // For models with reasoning, use output price as a baseline
    // (actual pricing varies by model)
    reasoningCost = (span.reasoningTokens / 1_000_000) * modelInfo.output;
  }

  const totalCost = inputCost + outputCost + reasoningCost;

  return {
    costUsd: Math.max(0, Number(totalCost.toFixed(6))),
    source: modelInfo.provider,
  };
}

export function batchComputeCosts(spans: SpanNode[], at?: Date): CostResult[] {
  return spans.map((span) => computeCost(span, at));
}

export function sumCosts(spans: SpanNode[], at?: Date): number {
  return spans.reduce((sum, span) => {
    const result = computeCost(span, at);
    return sum + (result.costUsd || 0);
  }, 0);
}
