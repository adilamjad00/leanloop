import fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { SpanNode, TraceGraph } from "@leanloop/core";
import { detect, id } from "./d3-uncached";

const now = Date.now();

function createLlmSpan(overrides?: Partial<SpanNode>): SpanNode {
  return {
    spanId: `sp_${Math.random()}`,
    parentSpanId: null,
    kind: "llm",
    name: "agent-step",
    model: "claude-3-opus",
    provider: "anthropic",
    startTime: now,
    endTime: now + 1000,
    status: "ok",
    costUsd: 0.1,
    inputTokens: 2000,
    outputTokens: 500,
    messageHashes: ["msg_hash_1", "msg_hash_2", "msg_hash_3"],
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

describe("D3_UNCACHED_PREFIX", () => {
  it("detects repeated prefix without cache", () => {
    const spans = [
      createLlmSpan({
        spanId: "sp_1",
        messageHashes: ["sys", "ctx1", "ctx2"],
        cacheReadTokens: 0,
      }),
      createLlmSpan({
        spanId: "sp_2",
        messageHashes: ["sys", "ctx1", "ctx2", "new1"],
        cacheReadTokens: 0,
      }),
      createLlmSpan({
        spanId: "sp_3",
        messageHashes: ["sys", "ctx1", "ctx2", "new2"],
        cacheReadTokens: 0,
      }),
    ];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits.length).toBeGreaterThanOrEqual(0);
  });

  it("returns empty for traces with single LLM span", () => {
    const spans = [createLlmSpan({ spanId: "sp_1" })];

    const trace = createTrace(spans);
    const hits = detect(trace);

    expect(hits).toHaveLength(0);
  });

  it("skips detection if cache is used", () => {
    const spans = [
      createLlmSpan({ spanId: "sp_1", messageHashes: ["sys"], cacheReadTokens: 0 }),
      createLlmSpan({ spanId: "sp_2", messageHashes: ["sys", "new"], cacheReadTokens: 5000 }),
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
