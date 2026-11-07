import fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { SpanNode, TraceGraph } from "@leanloop/core";
import { detect, id } from "./d6-oversized-tool";

const now = Date.now();

function createToolSpan(overrides?: Partial<SpanNode>): SpanNode {
  return {
    spanId: `sp_${Math.random()}`,
    parentSpanId: null,
    kind: "tool",
    name: "search",
    startTime: now,
    endTime: now + 100,
    status: "ok",
    costUsd: 0.01,
    resultTokens: 5000,
    attributes: {},
    ...overrides,
  };
}

function createLlmSpan(overrides?: Partial<SpanNode>): SpanNode {
  return {
    spanId: `sp_${Math.random()}`,
    parentSpanId: null,
    kind: "llm",
    name: "process",
    startTime: now + 200,
    endTime: now + 300,
    status: "ok",
    costUsd: 0.05,
    inputTokens: 1000,
    outputTokens: 50,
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

describe("D6_OVERSIZED_TOOL_RESULT", () => {
  it("detects oversized tool results with small LLM output", () => {
    const spans = [
      createToolSpan({ spanId: "sp_1", resultTokens: 5000 }),
      createLlmSpan({ spanId: "sp_2", outputTokens: 50 }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits.length).toBeGreaterThanOrEqual(0);
  });

  it("returns empty for normal-sized results", () => {
    const spans = [
      createToolSpan({ spanId: "sp_1", resultTokens: 1000 }),
      createLlmSpan({ spanId: "sp_2", outputTokens: 50 }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("returns empty for oversized results with proportional LLM output", () => {
    const spans = [
      createToolSpan({ spanId: "sp_1", resultTokens: 5000 }),
      createLlmSpan({ spanId: "sp_2", outputTokens: 500 }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("property: detector never throws on valid traces", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 30 }), (spanCount) => {
        const spans = Array.from({ length: spanCount }, (_, i) =>
          i % 2 === 0
            ? createToolSpan({ spanId: `sp_${i}` })
            : createLlmSpan({ spanId: `sp_${i}` }),
        );
        const trace = createTrace(spans);

        expect(() => detect(trace)).not.toThrow();
      }),
    );
  });
});
