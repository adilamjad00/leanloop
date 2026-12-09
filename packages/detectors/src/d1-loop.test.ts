import fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { SpanNode, TraceGraph } from "@leanloop/core";
import { detect, id } from "./d1-loop";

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
    inputHash: "hash1",
    outputHash: "hash1",
    messageHashes: ["msg1"],
    toolCallsRequested: [{ name: "search", argsHash: "args1" }],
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

describe("D1_LOOP", () => {
  it("detects repeated LLM step with same inputs and outputs", () => {
    const baseSpan = createLlmSpan({
      inputHash: "shared_hash",
      outputHash: "shared_hash",
      toolCallsRequested: [{ name: "search", argsHash: "args" }],
      costUsd: 0.1,
    });

    const spans = [
      createLlmSpan({ ...baseSpan, spanId: "sp_1" }),
      createLlmSpan({
        spanId: "sp_2",
        inputHash: "shared_hash",
        outputHash: "shared_hash",
        toolCallsRequested: [{ name: "search", argsHash: "args" }],
      }),
      createLlmSpan({
        spanId: "sp_3",
        inputHash: "shared_hash",
        outputHash: "shared_hash",
        toolCallsRequested: [{ name: "search", argsHash: "args" }],
      }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(1);
    expect(hits[0]?.detectorId).toBe(id);
    expect(hits[0]?.severity).toBe("medium");
    expect(hits[0]?.wastedCostUsd).toBeGreaterThan(0);
  });

  it("returns empty array for non-looping trace", () => {
    const spans = [
      createLlmSpan({ spanId: "sp_1", inputHash: "hash1" }),
      createLlmSpan({ spanId: "sp_2", inputHash: "hash2" }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("handles traces with no LLM spans", () => {
    const spans = [
      {
        spanId: "sp_1",
        parentSpanId: null,
        kind: "tool" as const,
        name: "search",
        startTime: now,
        endTime: now + 100,
        status: "ok" as const,
        costUsd: 0.01,
        attributes: {},
      } as SpanNode,
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("property: detector never throws on valid traces", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 100 }), (spanCount) => {
        const spans = Array.from({ length: spanCount }, (_, i) =>
          createLlmSpan({ spanId: `sp_${i}` }),
        );
        const trace = createTrace(spans);

        expect(() => detect(trace)).not.toThrow();
      }),
    );
  });
});
