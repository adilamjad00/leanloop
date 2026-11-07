import { describe, expect, it } from "vitest";

import type { SpanNode, TraceGraph } from "@leanloop/core";
import { runAll } from "./registry";

const now = Date.now();

function createLlmSpan(index: number, overrides?: Partial<SpanNode>): SpanNode {
  return {
    spanId: `sp_llm_${index}`,
    parentSpanId: null,
    kind: "llm",
    name: "agent-step",
    startTime: now + index * 1000,
    endTime: now + index * 1000 + 500,
    status: "ok",
    costUsd: 0.1,
    inputTokens: 1000 + index * 50,
    outputTokens: 100,
    model: "claude-3-opus",
    provider: "anthropic",
    messageHashes: [`msg_${index}_1`, `msg_${index}_2`],
    toolCallsRequested: [{ name: "search", argsHash: `args_${index}` }],
    attributes: {},
    ...overrides,
  };
}

function createToolSpan(index: number, overrides?: Partial<SpanNode>): SpanNode {
  return {
    spanId: `sp_tool_${index}`,
    parentSpanId: null,
    kind: "tool",
    name: "search",
    startTime: now + index * 1000 + 600,
    endTime: now + index * 1000 + 700,
    status: "ok",
    costUsd: 0.01,
    resultTokens: 500,
    toolArgsHash: `args_${index}`,
    attributes: {},
    ...overrides,
  };
}

function createTrace(spans: SpanNode[]): TraceGraph {
  return {
    traceId: "tr_benchmark",
    projectId: "proj_1",
    taskType: null,
    outcome: "unknown",
    outcomeSource: null,
    spans,
    totalCostUsd: spans.reduce((sum, s) => sum + (s.costUsd || 0), 0),
  };
}

describe("Detector Performance", () => {
  it("runs all 8 detectors on 500-span trace in under 20ms", () => {
    // Create a 500-span trace with alternating LLM and tool spans
    const spans: SpanNode[] = [];
    for (let i = 0; i < 250; i++) {
      spans.push(createLlmSpan(i * 2));
      spans.push(createToolSpan(i * 2 + 1));
    }

    const trace = createTrace(spans);

    const startTime = performance.now();
    const hits = runAll(trace);
    const endTime = performance.now();

    const elapsed = endTime - startTime;

    console.log(`Ran 8 detectors on 500-span trace in ${elapsed.toFixed(2)}ms`);
    console.log(`Found ${hits.length} findings`);

    // Should complete in under 20ms
    expect(elapsed).toBeLessThan(20);

    // Should return array of hits
    expect(Array.isArray(hits)).toBe(true);
  });

  it("handles large traces efficiently", () => {
    // Create a 1000-span trace
    const spans: SpanNode[] = [];
    for (let i = 0; i < 500; i++) {
      spans.push(createLlmSpan(i * 2));
      spans.push(createToolSpan(i * 2 + 1));
    }

    const trace = createTrace(spans);

    const startTime = performance.now();
    const hits = runAll(trace);
    const endTime = performance.now();

    const elapsed = endTime - startTime;

    console.log(`Ran 8 detectors on 1000-span trace in ${elapsed.toFixed(2)}ms`);
    console.log(`Found ${hits.length} findings`);

    // Should scale reasonably (allow 2x for larger input)
    expect(elapsed).toBeLessThan(40);
  });
});
