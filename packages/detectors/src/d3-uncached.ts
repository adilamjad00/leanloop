import type { DetectorHit, SpanNode, TraceGraph } from "@leanloop/core";

export const id = "D3_UNCACHED_PREFIX";
export const version = "1.0.0";

export interface D3Config {
  minPrefixTokens: number;
  cacheReadThreshold: number;
  minWasteCostUsd: number;
  inputPricePerMToken: number;
  cacheReadPricePerMToken: number;
}

export const defaultConfig: D3Config = {
  minPrefixTokens: 1024,
  cacheReadThreshold: 0.2,
  minWasteCostUsd: 0.001,
  inputPricePerMToken: 3,
  cacheReadPricePerMToken: 0.3,
};

export function detect(trace: TraceGraph, config: D3Config = defaultConfig): DetectorHit[] {
  const hits: DetectorHit[] = [];

  // Get all LLM spans
  const llmSpans = trace.spans.filter((s) => s.kind === "llm");
  if (llmSpans.length < 2) return hits;

  // Group by model
  const spansByModel = new Map<string | undefined, SpanNode[]>();
  for (const span of llmSpans) {
    const model = span.model;
    if (!spansByModel.has(model)) {
      spansByModel.set(model, []);
    }
    spansByModel.get(model)?.push(span);
  }

  // Find uncached prefixes per model
  for (const [model, spans] of spansByModel) {
    if (spans.length < 2) continue;

    const baseSpan = spans[0];
    if (!baseSpan?.messageHashes) continue;

    // Find longest common prefix
    const prefixLength = findCommonPrefixLength(spans);
    if (prefixLength === 0) continue;

    // Estimate prefix tokens (rough approximation)
    const prefixTokens = prefixLength * 100;
    if (prefixTokens < config.minPrefixTokens) continue;

    // Check cache usage on spans after first
    let isCached = false;
    for (let i = 1; i < spans.length; i++) {
      const span = spans[i];
      if (!span) continue;
      const cacheReadTokens = span.cacheReadTokens || 0;
      const threshold = (prefixTokens / 1_000_000) * config.cacheReadThreshold;
      if (cacheReadTokens / 1_000_000 > threshold) {
        isCached = true;
        break;
      }
    }

    if (!isCached) {
      // Calculate waste: (prefixTokens × spans after first) × (input price - cache read price)
      const wastedSpans = spans.length - 1;
      const costDiff = config.inputPricePerMToken - config.cacheReadPricePerMToken;
      const wastedCost = (prefixTokens / 1_000_000) * wastedSpans * costDiff;

      if (wastedCost >= config.minWasteCostUsd) {
        const prefixHash = baseSpan.messageHashes?.[0]?.substring(0, 3) || "unk";

        hits.push({
          detectorId: id,
          fingerprint: `${id}|${model}|${prefixHash}`,
          severity: wastedCost > 0.1 ? "high" : "medium",
          wastedCostUsd: wastedCost,
          wastedTokens: prefixTokens * wastedSpans,
          evidenceSpanIds: spans.map((s) => s.spanId),
          details: {
            prefixLength,
            estimatedPrefixTokens: prefixTokens,
            spansAfterFirst: wastedSpans,
            model,
          },
          fixRecipe: {
            type: "enable_prompt_cache",
            provider: baseSpan.provider || "unknown",
            prefixMessages: prefixLength,
          },
        });
      }
    }
  }

  return hits;
}

function findCommonPrefixLength(spans: SpanNode[]): number {
  const baseSpan = spans[0];
  if (!baseSpan?.messageHashes) return 0;

  const firstHashes = baseSpan.messageHashes;
  let prefixLength = firstHashes.length;

  for (let i = 1; i < spans.length; i++) {
    const span = spans[i];
    if (!span?.messageHashes) {
      return 0;
    }

    const hashes = span.messageHashes;
    let matchLength = 0;

    for (let j = 0; j < Math.min(firstHashes.length, hashes.length); j++) {
      if (firstHashes[j] === hashes[j]) {
        matchLength++;
      } else {
        break;
      }
    }

    prefixLength = Math.min(prefixLength, matchLength);
  }

  return prefixLength;
}
