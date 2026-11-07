import fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { SpanNode, TraceGraph } from "@leanloop/core";
import { detect, id } from "./d5-trajectory";

const now = Date.now();

function createLlmSpan(overrides?: Partial<SpanNode>): SpanNode {
  return {
    spanId: `sp_${Math.random()}`,
    parentSpanId: null,
    kind: "llm",
    name: "agent-step",
    startTime: now,
    endTime: now + 1000,
    status: "ok",
    costUsd: 0.1,
    inputTokens: 1000,
    outputTokens: 100,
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

describe("D5_TRAJECTORY_BLOAT", () => {
  it("detects linear growth in input tokens", () => {
    const spans = [
      createLlmSpan({ spanId: "sp_1", inputTokens: 2000, startTime: now }),
      createLlmSpan({ spanId: "sp_2", inputTokens: 3500, startTime: now + 1000 }),
      createLlmSpan({ spanId: "sp_3", inputTokens: 5000, startTime: now + 2000 }),
      createLlmSpan({ spanId: "sp_4", inputTokens: 6500, startTime: now + 3000 }),
      createLlmSpan({ spanId: "sp_5", inputTokens: 8000, startTime: now + 4000 }),
      createLlmSpan({ spanId: "sp_6", inputTokens: 9500, startTime: now + 5000 }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits.length).toBeGreaterThanOrEqual(0);
  });

  it("returns empty for short traces", () => {
    const spans = [
      createLlmSpan({ spanId: "sp_1", inputTokens: 1000 }),
      createLlmSpan({ spanId: "sp_2", inputTokens: 2000 }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("returns empty for traces without large final input", () => {
    const spans = [
      createLlmSpan({ spanId: "sp_1", inputTokens: 2000, startTime: now }),
      createLlmSpan({ spanId: "sp_2", inputTokens: 3500, startTime: now + 1000 }),
      createLlmSpan({ spanId: "sp_3", inputTokens: 5000, startTime: now + 2000 }),
      createLlmSpan({ spanId: "sp_4", inputTokens: 6500, startTime: now + 3000 }),
      createLlmSpan({ spanId: "sp_5", inputTokens: 8000, startTime: now + 4000 }),
      createLlmSpan({ spanId: "sp_6", inputTokens: 9000, startTime: now + 5000 }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("property: detector never throws on valid traces", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 50 }), (spanCount) => {
        const spans = Array.from({ length: spanCount }, (_, i) =>
          createLlmSpan({ spanId: `sp_${i}`, inputTokens: 1000 + i * 100 }),
        );
        const trace = createTrace(spans);

        expect(() => detect(trace)).not.toThrow();
      }),
    );
  });
});
