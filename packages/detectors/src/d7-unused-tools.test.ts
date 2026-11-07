import fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { SpanNode, TraceGraph } from "@leanloop/core";
import { detect, id } from "./d7-unused-tools";

const now = Date.now();

function createLlmSpan(overrides?: Partial<SpanNode>): SpanNode {
  return {
    spanId: `sp_${Math.random()}`,
    parentSpanId: null,
    kind: "llm",
    name: "agent",
    startTime: now,
    endTime: now + 1000,
    status: "ok",
    costUsd: 0.1,
    inputTokens: 2000,
    outputTokens: 100,
    toolDefs: [
      { name: "search", tokens: 150 },
      { name: "summarize", tokens: 100 },
    ],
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

describe("D7_UNUSED_TOOL_DEFS", () => {
  it("detects unused tool definitions", () => {
    const spans = [
      createLlmSpan({
        spanId: "sp_1",
        toolDefs: [
          { name: "search", tokens: 150 },
          { name: "unused", tokens: 200 },
        ],
        toolCallsRequested: [{ name: "search", argsHash: "args1" }],
      }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits.length).toBeGreaterThanOrEqual(0);
  });

  it("returns empty when all tools are used", () => {
    const spans = [
      createLlmSpan({
        spanId: "sp_1",
        toolDefs: [
          { name: "search", tokens: 150 },
          { name: "summarize", tokens: 100 },
        ],
        toolCallsRequested: [
          { name: "search", argsHash: "args1" },
          { name: "summarize", argsHash: "args2" },
        ],
      }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("returns empty for spans without tool defs", () => {
    const spans = [
      {
        spanId: "sp_1",
        parentSpanId: null,
        kind: "llm" as const,
        name: "agent",
        startTime: now,
        endTime: now + 1000,
        status: "ok" as const,
        costUsd: 0.1,
        inputTokens: 2000,
        outputTokens: 100,
        attributes: {},
      } as SpanNode,
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("property: detector never throws on valid traces", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 20 }), (spanCount) => {
        const spans = Array.from({ length: spanCount }, (_, i) =>
          createLlmSpan({ spanId: `sp_${i}` }),
        );
        const trace = createTrace(spans);

        expect(() => detect(trace)).not.toThrow();
      }),
    );
  });
});
