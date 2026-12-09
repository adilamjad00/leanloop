import fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { SpanNode, TraceGraph } from "@leanloop/core";
import { detect, id } from "./d2-redundant";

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
    outputHash: "result1",
    toolArgsHash: "args1",
    resultTokens: 100,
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

describe("D2_REDUNDANT_TOOL_CALL", () => {
  it("detects duplicate tool calls with identical results", () => {
    const spans = [
      createToolSpan({ spanId: "sp_1", toolArgsHash: "args", outputHash: "result" }),
      createToolSpan({ spanId: "sp_2", toolArgsHash: "args", outputHash: "result" }),
      createToolSpan({ spanId: "sp_3", toolArgsHash: "args", outputHash: "result" }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(1);
    expect(hits[0]?.detectorId).toBe(id);
    expect(hits[0]?.wastedCostUsd).toBeGreaterThan(0);
  });

  it("returns empty array for unique tool calls", () => {
    const spans = [
      createToolSpan({ spanId: "sp_1", toolArgsHash: "args1", outputHash: "result1" }),
      createToolSpan({ spanId: "sp_2", toolArgsHash: "args2", outputHash: "result2" }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("excludes mutating tools", () => {
    const spans = [
      createToolSpan({ spanId: "sp_1", name: "update_db", toolArgsHash: "args", outputHash: "ok" }),
      createToolSpan({ spanId: "sp_2", name: "update_db", toolArgsHash: "args", outputHash: "ok" }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace, { mutatingTools: ["update_db"], minWasteCostUsd: 0.001 });

    expect(hits).toHaveLength(0);
  });

  it("property: detector never throws on valid traces", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 50 }), (spanCount) => {
        const spans = Array.from({ length: spanCount }, (_, i) =>
          createToolSpan({ spanId: `sp_${i}` }),
        );
        const trace = createTrace(spans);

        expect(() => detect(trace)).not.toThrow();
      }),
    );
  });
});
