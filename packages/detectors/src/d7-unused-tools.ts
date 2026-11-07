import type { DetectorHit, SpanNode, TraceGraph } from "@leanloop/core";

export const id = "D7_UNUSED_TOOL_DEFS";
export const version = "1.0.0";

export interface D7Config {
  minWasteCostUsd: number;
  inputPricePerMToken: number;
}

export const defaultConfig: D7Config = {
  minWasteCostUsd: 0.001,
  inputPricePerMToken: 3,
};

export function detect(trace: TraceGraph, config: D7Config = defaultConfig): DetectorHit[] {
  const hits: DetectorHit[] = [];

  // Map spans by name
  const spansByName = new Map<string, SpanNode[]>();
  for (const span of trace.spans) {
    if (span.kind !== "llm" || !span.toolDefs) continue;
    if (!spansByName.has(span.name)) {
      spansByName.set(span.name, []);
    }
    spansByName.get(span.name)?.push(span);
  }

  // For each span name, find tools never called
  for (const [spanName, spans] of spansByName) {
    if (spans.length === 0) continue;

    // Collect all defined tools and all called tools
    const definedTools = new Set<string>();
    const calledTools = new Set<string>();

    for (const span of spans) {
      if (span.toolDefs) {
        for (const t of span.toolDefs) {
          definedTools.add(t.name);
        }
      }
      if (span.toolCallsRequested) {
        for (const t of span.toolCallsRequested) {
          calledTools.add(t.name);
        }
      }
    }

    // Find unused tools
    const unusedTools: Array<{ name: string; tokens: number }> = [];
    for (const toolDef of spans[0]?.toolDefs || []) {
      if (!calledTools.has(toolDef.name)) {
        unusedTools.push(toolDef);
      }
    }

    if (unusedTools.length === 0) continue;

    // Calculate waste: unused tool tokens times count of spans times input price
    const totalUnusedTokens = unusedTools.reduce((sum, t) => sum + t.tokens, 0);
    const wastedTokens = totalUnusedTokens * spans.length;
    const wastedCost = (wastedTokens / 1_000_000) * config.inputPricePerMToken;

    if (wastedCost >= config.minWasteCostUsd) {
      hits.push({
        detectorId: id,
        fingerprint: `${id}|${spanName}`,
        severity: totalUnusedTokens > 500 ? "medium" : "low",
        wastedCostUsd: wastedCost,
        wastedTokens,
        evidenceSpanIds: spans.map((s) => s.spanId),
        details: {
          spanName,
          unusedToolCount: unusedTools.length,
          unusedTools: unusedTools.map((t) => t.name),
        },
        fixRecipe: {
          type: "prune_tool_defs",
          spanName,
          removeTools: unusedTools.map((t) => t.name),
        },
      });
    }
  }

  return hits;
}
