import { describe, expect, it } from "vitest";

import type { SpanNode, TraceGraph } from "@leanloop/core";
import { enableDetector, getDetector, listDetectors, runAll, runDetector } from "./registry";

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

describe("Detector Registry", () => {
  it("lists all detectors", () => {
    const detectors = listDetectors();
    expect(detectors.length).toBe(8);
    expect(detectors.map((d) => d.id)).toContain("D1_LOOP");
    expect(detectors.map((d) => d.id)).toContain("D8_RETRY_STORM");
  });

  it("gets detector by id", () => {
    const d1 = getDetector("D1_LOOP");
    expect(d1).toBeDefined();
    expect(d1?.version).toBe("1.0.0");
  });

  it("returns undefined for unknown detector", () => {
    const unknown = getDetector("D99_UNKNOWN");
    expect(unknown).toBeUndefined();
  });

  it("enables and disables detectors", () => {
    const d1 = getDetector("D1_LOOP");
    expect(d1?.enabled).toBe(true);

    enableDetector("D1_LOOP", false);
    const disabled = getDetector("D1_LOOP");
    expect(disabled?.enabled).toBe(false);

    // Reset
    enableDetector("D1_LOOP", true);
  });

  it("runs all enabled detectors", () => {
    const spans = [createLlmSpan({ spanId: "sp_1" }), createLlmSpan({ spanId: "sp_2" })];

    const trace = createTrace(spans);
    const hits = runAll(trace);

    // Should have some hits (depends on trace content and detector sensitivity)
    expect(Array.isArray(hits)).toBe(true);
  });

  it("respects enabled set in config", () => {
    const spans = [createLlmSpan({ spanId: "sp_1" }), createLlmSpan({ spanId: "sp_2" })];

    const trace = createTrace(spans);

    // Only run D1
    const hits = runAll(trace, {
      enabled: new Set(["D1_LOOP"]),
    });

    // All hits should be from D1
    for (const hit of hits) {
      expect(hit.detectorId).toBe("D1_LOOP");
    }
  });

  it("runs single detector", () => {
    const spans = [createLlmSpan({ spanId: "sp_1" }), createLlmSpan({ spanId: "sp_2" })];

    const trace = createTrace(spans);
    const hits = runDetector("D1_LOOP", trace);

    // All hits should be from D1
    for (const hit of hits) {
      expect(hit.detectorId).toBe("D1_LOOP");
    }
  });

  it("returns empty for unknown detector", () => {
    const spans = [createLlmSpan({ spanId: "sp_1" })];
    const trace = createTrace(spans);

    const hits = runDetector("D99_UNKNOWN", trace);
    expect(hits).toHaveLength(0);
  });
});
