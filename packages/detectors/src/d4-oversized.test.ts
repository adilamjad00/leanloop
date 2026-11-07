import fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { SpanNode, TraceGraph } from "@leanloop/core";
import { detect, id } from "./d4-oversized";

const now = Date.now();

function createLlmSpan(overrides?: Partial<SpanNode>): SpanNode {
  return {
    spanId: `sp_${Math.random()}`,
    parentSpanId: null,
    kind: "llm",
    name: "classify",
    model: "claude-3-opus",
    provider: "anthropic",
    startTime: now,
    endTime: now + 500,
    status: "ok",
    costUsd: 0.05,
    inputTokens: 1000,
    outputTokens: 100,
    toolCallsRequested: [],
    attributes: {},
    ...overrides,
  };
}

function createTrace(spans: SpanNode[]): TraceGraph {
  return {
    traceId: "tr_1",
    projectId: "proj_1",
    taskType: null,
    outcome: "unknown",
    outcomeSource: null,
    spans,
    totalCostUsd: spans.reduce((sum, s) => sum + (s.costUsd || 0), 0),
  };
}

describe("D4_OVERSIZED_MODEL", () => {
  it("returns empty array when no premium models used", () => {
    const spans = [createLlmSpan({ spanId: "sp_1", model: "claude-3-haiku" })];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("returns empty for complex spans", () => {
    const spans = [
      createLlmSpan({
        spanId: "sp_1",
        model: "claude-3-opus",
        outputTokens: 500,
      }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("property: detector never throws on valid traces", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 30 }), (spanCount) => {
        const spans = Array.from({ length: spanCount }, (_, i) =>
          createLlmSpan({ spanId: `sp_${i}` }),
        );
        const trace = createTrace(spans);

        expect(() => detect(trace)).not.toThrow();
      }),
    );
  });
});
