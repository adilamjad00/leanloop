import { Trace } from "@leanloop/core";

export interface Patch {
  strategy: string;
  description: string;
  apply: (trace: Trace) => Trace;
  estimatedSavings: number; // percentage
}

export const patchLibrary: Record<string, Patch> = {
  LOOP_DETECTION: {
    strategy: "loop_detection",
    description: "Detect and exit loops early",
    estimatedSavings: 54,
    apply: (trace: Trace) => {
      // Remove spans that are part of loops
      const modifiedTrace = structuredClone(trace);
      const spanIds = new Set(modifiedTrace.spans.map((s) => s.spanId));

      // Group spans by name to find repetition patterns
      const spansByName = new Map<string, typeof modifiedTrace.spans>();
      for (const span of modifiedTrace.spans) {
        if (!spansByName.has(span.name)) {
          spansByName.set(span.name, []);
        }
        spansByName.get(span.name)!.push(span);
      }

      // Remove duplicate sequential spans (loop indicators)
      const toRemove = new Set<string>();
      for (const [name, spans] of spansByName) {
        if (spans.length >= 3) {
          // Remove all but first two instances
          for (let i = 2; i < spans.length; i++) {
            toRemove.add(spans[i].spanId);
          }
        }
      }

      modifiedTrace.spans = modifiedTrace.spans.filter(
        (s) => !toRemove.has(s.spanId),
      );

      // Recalculate cost
      modifiedTrace.totalCostUsd = modifiedTrace.spans.reduce(
        (sum, s) => sum + (s.costUsd || 0),
        0,
      );

      return modifiedTrace;
    },
  },

  PROMPT_CACHING: {
    strategy: "prompt_caching",
    description: "Cache repeated prompt prefixes",
    estimatedSavings: 40,
    apply: (trace: Trace) => {
      const modifiedTrace = structuredClone(trace);

      // For LLM spans, identify and mark cacheable prefixes
      for (const span of modifiedTrace.spans) {
        if (span.kind === "llm" && span.request) {
          // Reduce request size by assuming caching is enabled
          if (span.inputTokens) {
            const cachedTokens = Math.floor(span.inputTokens * 0.6);
            span.inputTokens = Math.ceil(span.inputTokens * 0.4);
            // Add metadata
            if (!span.metadata) span.metadata = {};
            span.metadata.cacheReadTokens = cachedTokens;
          }

          // Recalculate cost based on reduced tokens
          if (span.model && span.inputTokens) {
            const modelConfig = getModelCost(span.model);
            if (modelConfig) {
              const newCost =
                (span.inputTokens * modelConfig.inputCost +
                  (span.outputTokens || 0) * modelConfig.outputCost) /
                1000000;
              span.costUsd = newCost;
            }
          }
        }
      }

      // Recalculate total cost
      modifiedTrace.totalCostUsd = modifiedTrace.spans.reduce(
        (sum, s) => sum + (s.costUsd || 0),
        0,
      );

      return modifiedTrace;
    },
  },

  CONTEXT_REDUCTION: {
    strategy: "context_reduction",
    description: "Reduce context window to necessary information only",
    estimatedSavings: 28,
    apply: (trace: Trace) => {
      const modifiedTrace = structuredClone(trace);

      // Reduce input tokens by trimming unnecessary context
      for (const span of modifiedTrace.spans) {
        if (span.kind === "llm") {
          // Reduce input tokens by 30% (trim context)
          if (span.inputTokens) {
            span.inputTokens = Math.floor(span.inputTokens * 0.7);
          }

          // Recalculate cost
          if (span.model && span.inputTokens) {
            const modelConfig = getModelCost(span.model);
            if (modelConfig) {
              const newCost =
                (span.inputTokens * modelConfig.inputCost +
                  (span.outputTokens || 0) * modelConfig.outputCost) /
                1000000;
              span.costUsd = newCost;
            }
          }
        }
      }

      // Recalculate total cost
      modifiedTrace.totalCostUsd = modifiedTrace.spans.reduce(
        (sum, s) => sum + (s.costUsd || 0),
        0,
      );

      return modifiedTrace;
    },
  },

  TOOL_OPTIMIZATION: {
    strategy: "tool_optimization",
    description: "Reduce tool result verbosity",
    estimatedSavings: 22,
    apply: (trace: Trace) => {
      const modifiedTrace = structuredClone(trace);

      // Reduce tokens by removing large tool outputs
      for (const span of modifiedTrace.spans) {
        if (span.kind === "llm" && span.output) {
          // Trim output to essential information
          if (span.outputTokens) {
            span.outputTokens = Math.floor(span.outputTokens * 0.8);
          }

          // Recalculate cost
          if (span.model && span.inputTokens) {
            const modelConfig = getModelCost(span.model);
            if (modelConfig) {
              const newCost =
                (span.inputTokens * modelConfig.inputCost +
                  (span.outputTokens || 0) * modelConfig.outputCost) /
                1000000;
              span.costUsd = newCost;
            }
          }
        }
      }

      // Recalculate total cost
      modifiedTrace.totalCostUsd = modifiedTrace.spans.reduce(
        (sum, s) => sum + (s.costUsd || 0),
        0,
      );

      return modifiedTrace;
    },
  },
};

function getModelCost(
  model: string,
): { inputCost: number; outputCost: number } | null {
  const costs: Record<string, { inputCost: number; outputCost: number }> = {
    "gpt-4": { inputCost: 30, outputCost: 60 },
    "gpt-3.5-turbo": { inputCost: 0.5, outputCost: 1.5 },
    "claude-3-opus": { inputCost: 15, outputCost: 75 },
    "claude-3-sonnet": { inputCost: 3, outputCost: 15 },
  };

  return costs[model] || null;
}

export function getPatch(strategy: string): Patch | null {
  return patchLibrary[strategy] || null;
}

export function compareTraces(original: Trace, patched: Trace) {
  return {
    originalCost: original.totalCostUsd,
    patchedCost: patched.totalCostUsd,
    costSavings: original.totalCostUsd - patched.totalCostUsd,
    costSavingsPercent:
      ((original.totalCostUsd - patched.totalCostUsd) / original.totalCostUsd) * 100,
    originalTokens: original.spans.reduce(
      (sum, s) => sum + (s.inputTokens || 0) + (s.outputTokens || 0),
      0,
    ),
    patchedTokens: patched.spans.reduce(
      (sum, s) => sum + (s.inputTokens || 0) + (s.outputTokens || 0),
      0,
    ),
    originalSpans: original.spans.length,
    patchedSpans: patched.spans.length,
    outcomeImproved:
      original.outcome === "success" && patched.outcome === "success" ? 1 : 0,
  };
}
