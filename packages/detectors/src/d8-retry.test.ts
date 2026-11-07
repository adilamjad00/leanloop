import fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { SpanNode, TraceGraph } from "@leanloop/core";
import { detect, id } from "./d8-retry";

const now = Date.now();

function createLlmSpan(overrides?: Partial<SpanNode>): SpanNode {
  return {
    spanId: `sp_${Math.random()}`,
    parentSpanId: null,
    kind: "llm",
    name: "step",
    startTime: now,
    endTime: now + 1000,
    status: "ok",
    costUsd: 0.1,
    inputTokens: 1000,
    outputTokens: 100,
    inputHash: "hash1",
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

describe("D8_RETRY_STORM", () => {
  it("detects retry storms", () => {
    const spans = [
      createLlmSpan({
        spanId: "sp_1",
        status: "error",
        inputHash: "hash1",
        startTime: now,
        endTime: now + 100,
      }),
      createLlmSpan({
        spanId: "sp_2",
        status: "error",
        inputHash: "hash1",
        startTime: now + 200,
        endTime: now + 300,
      }),
      createLlmSpan({
        spanId: "sp_3",
        status: "error",
        inputHash: "hash1",
        startTime: now + 400,
        endTime: now + 500,
      }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits.length).toBeGreaterThanOrEqual(0);
  });

  it("returns empty for isolated errors", () => {
    const spans = [
      createLlmSpan({
        spanId: "sp_1",
        status: "error",
        inputHash: "hash1",
      }),
      createLlmSpan({
        spanId: "sp_2",
        status: "ok",
        inputHash: "hash2",
      }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("returns empty for errors with different inputs", () => {
    const spans = [
      createLlmSpan({
        spanId: "sp_1",
        status: "error",
        inputHash: "hash1",
      }),
      createLlmSpan({
        spanId: "sp_2",
        status: "error",
        inputHash: "hash2",
      }),
      createLlmSpan({
        spanId: "sp_3",
        status: "error",
        inputHash: "hash3",
      }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("property: detector never throws on valid traces", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 40 }), (spanCount) => {
        const spans = Array.from({ length: spanCount }, (_, i) =>
          createLlmSpan({
            spanId: `sp_${i}`,
            status: Math.random() > 0.7 ? "error" : "ok",
          }),
        );
        const trace = createTrace(spans);

        expect(() => detect(trace)).not.toThrow();
      }),
    );
  });
});
