import type { DetectorHit, SpanNode, TraceGraph } from "@leanloop/core";

export const id = "D1_LOOP";
export const version = "1.0.0";

export interface D1Config {
  minRepeats: number;
  minWasteCostUsd: number;
}

export const defaultConfig: D1Config = {
  minRepeats: 3,
  minWasteCostUsd: 0.001,
};

export function detect(trace: TraceGraph, config: D1Config = defaultConfig): DetectorHit[] {
  const hits: DetectorHit[] = [];

  // Group LLM spans by parent
  const spansByParent = new Map<string | null, SpanNode[]>();
  for (const span of trace.spans) {
    if (span.kind !== "llm") continue;
    const parent = span.parentSpanId;
    if (!spansByParent.has(parent)) {
      spansByParent.set(parent, []);
    }
    spansByParent.get(parent)?.push(span);
  }

  // Check each parent group for loops
  for (const [, parentSpans] of spansByParent) {
    const loops = findLoops(parentSpans, config, trace.outcome);
    hits.push(...loops);
  }

  return hits;
}

function findLoops(
  spans: SpanNode[],
  config: D1Config,
  traceOutcome: string | null,
): DetectorHit[] {
  const hits: DetectorHit[] = [];

  for (let i = 0; i < spans.length - config.minRepeats + 1; i++) {
    const sequence = spans.slice(i, i + config.minRepeats);

    // Check if all spans in sequence have identical inputHash and toolCallsRequested
    const base = sequence[0];
    if (!base) continue;

    const baseHash = base.inputHash;
    const baseTools = JSON.stringify(base.toolCallsRequested || []);
    const baseResultHash = base.outputHash;

    let allMatch = true;
    for (let j = 1; j < sequence.length; j++) {
      const s = sequence[j];
      if (!s) {
        allMatch = false;
        break;
      }
      if (
        s.inputHash !== baseHash ||
        JSON.stringify(s.toolCallsRequested || []) !== baseTools ||
        s.outputHash !== baseResultHash
      ) {
        allMatch = false;
        break;
      }
    }

    if (allMatch && baseHash) {
      // Calculate waste: cost of repeats beyond first two
      const repeats = sequence.length - 2;
      let wastedCost = 0;
      let wastedTokens = 0;

      for (let j = 2; j < sequence.length; j++) {
        const s = sequence[j];
        if (!s) continue;
        wastedCost += s.costUsd || 0;
        wastedTokens += (s.inputTokens || 0) + (s.outputTokens || 0);
      }

      if (wastedCost >= config.minWasteCostUsd) {
        const toolNames = (base.toolCallsRequested || []).map((t) => t.name).join(",");
        const severity = wastedCost > 0.1 || traceOutcome === "failure" ? "high" : "medium";

        hits.push({
          detectorId: id,
          fingerprint: `${id}|${base.name}|${toolNames}`,
          severity,
          wastedCostUsd: wastedCost,
          wastedTokens,
          evidenceSpanIds: sequence.map((s) => s.spanId),
          details: {
            repeats,
            sequenceLength: sequence.length,
          },
          fixRecipe: {
            type: "cap_steps",
            agentName: base.name,
            maxSteps: i + 2,
          },
        });
      }
    }
  }

  return hits;
}
