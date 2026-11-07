import { describe, expect, it } from "vitest";

import type { SpanNode, TraceGraph } from "@leanloop/core";

import { assembleTrace, inferOutcome } from "./assemble";

const now = Date.now();

function createSpan(overrides?: Partial<SpanNode>): SpanNode {
  return {
    spanId: "sp_1",
    parentSpanId: null,
    kind: "agent",
    name: "test-agent",
    startTime: now,
    endTime: now + 1000,
    status: "ok",
    costUsd: 0.1,
    attributes: {},
    ...overrides,
  };
}

describe("assemble", () => {
  describe("assembleTrace", () => {
    it("assembles a simple single-span trace", () => {
      const spans = [createSpan()];
      const result = assembleTrace({
        projectId: "proj_1",
        traceId: "tr_1",
        spans,
      });

      expect(result.traceId).toBe("tr_1");
      expect(result.projectId).toBe("proj_1");
      expect(result.spans).toHaveLength(1);
      expect(result.totalCostUsd).toBeCloseTo(0.1, 5);
    });

    it("sorts spans by startTime", () => {
      const span1 = createSpan({ spanId: "sp_1", startTime: now + 100 });
      const span2 = createSpan({ spanId: "sp_2", startTime: now });
      const span3 = createSpan({ spanId: "sp_3", startTime: now + 50 });

      const result = assembleTrace({
        projectId: "proj_1",
        traceId: "tr_1",
        spans: [span1, span2, span3],
      });

      expect(result.spans[0]?.spanId).toBe("sp_2");
      expect(result.spans[1]?.spanId).toBe("sp_3");
      expect(result.spans[2]?.spanId).toBe("sp_1");
    });

    it("links parent-child relationships", () => {
      const rootSpan = createSpan({ spanId: "root", startTime: now });
      const childSpan = createSpan({
        spanId: "child",
        parentSpanId: "root",
        startTime: now + 100,
      });

      const result = assembleTrace({
        projectId: "proj_1",
        traceId: "tr_1",
        spans: [childSpan, rootSpan],
      });

      expect(result.spans).toHaveLength(2);
      expect(result.spans[0]?.spanId).toBe("root");
      expect(result.spans[1]?.spanId).toBe("child");
      expect(result.spans[1]?.parentSpanId).toBe("root");
    });

    it("clears parent links to non-existent spans", () => {
      const span = createSpan({ spanId: "sp_1", parentSpanId: "non_existent" });

      const result = assembleTrace({
        projectId: "proj_1",
        traceId: "tr_1",
        spans: [span],
      });

      expect(result.spans[0]?.parentSpanId).toBeNull();
    });

    it("deduplicates spans by spanId", () => {
      const span1 = createSpan({ spanId: "sp_1", costUsd: 0.1 });
      const span2 = createSpan({ spanId: "sp_1", costUsd: 0.2 });
      const span3 = createSpan({ spanId: "sp_2", costUsd: 0.05 });

      const result = assembleTrace({
        projectId: "proj_1",
        traceId: "tr_1",
        spans: [span1, span2, span3],
      });

      expect(result.spans).toHaveLength(2);
      expect(result.spans[0]?.costUsd).toBeCloseTo(0.1, 5);
      expect(result.totalCostUsd).toBeCloseTo(0.15, 5);
    });

    it("derives taskType from provided value", () => {
      const span = createSpan();
      const result = assembleTrace({
        projectId: "proj_1",
        traceId: "tr_1",
        spans: [span],
        taskType: "custom-task",
      });

      expect(result.taskType).toBe("custom-task");
    });

    it("derives taskType from root span attributes", () => {
      const span = createSpan({
        spanId: "root",
        attributes: { taskType: "support.reply" },
      });

      const result = assembleTrace({
        projectId: "proj_1",
        traceId: "tr_1",
        spans: [span],
      });

      expect(result.taskType).toBe("support.reply");
    });

    it("derives taskType from root span name as fallback", () => {
      const span = createSpan({ spanId: "root", name: "email-classifier" });

      const result = assembleTrace({
        projectId: "proj_1",
        traceId: "tr_1",
        spans: [span],
      });

      expect(result.taskType).toBe("email-classifier");
    });

    it("returns null taskType when not available", () => {
      const span = createSpan({ spanId: "root", name: "" });

      const result = assembleTrace({
        projectId: "proj_1",
        traceId: "tr_1",
        spans: [span],
      });

      expect(result.taskType).toBeNull();
    });

    it("computes total cost correctly", () => {
      const spans = [
        createSpan({ spanId: "sp_1", costUsd: 0.1 }),
        createSpan({ spanId: "sp_2", costUsd: 0.2 }),
        createSpan({ spanId: "sp_3", costUsd: null }),
        createSpan({ spanId: "sp_4", costUsd: -0.05 }),
      ];

      const result = assembleTrace({
        projectId: "proj_1",
        traceId: "tr_1",
        spans,
      });

      // 0.1 + 0.2 + 0 + 0 (negative clamped to 0) = 0.3
      expect(result.totalCostUsd).toBeCloseTo(0.3, 5);
    });

    it("handles out-of-order spans", () => {
      const spans = [
        createSpan({ spanId: "sp_3", startTime: now + 200 }),
        createSpan({ spanId: "sp_1", startTime: now }),
        createSpan({ spanId: "sp_2", startTime: now + 100 }),
      ];

      const result = assembleTrace({
        projectId: "proj_1",
        traceId: "tr_1",
        spans,
      });

      expect(result.spans.map((s) => s.spanId)).toEqual(["sp_1", "sp_2", "sp_3"]);
    });

    it("handles complex parent-child hierarchy", () => {
      const spans = [
        createSpan({ spanId: "root", parentSpanId: null }),
        createSpan({ spanId: "child1", parentSpanId: "root" }),
        createSpan({ spanId: "child2", parentSpanId: "root" }),
        createSpan({ spanId: "grandchild", parentSpanId: "child1" }),
      ];

      const result = assembleTrace({
        projectId: "proj_1",
        traceId: "tr_1",
        spans,
      });

      expect(result.spans).toHaveLength(4);
      const spanMap = new Map(result.spans.map((s) => [s.spanId, s]));
      expect(spanMap.get("child1")?.parentSpanId).toBe("root");
      expect(spanMap.get("grandchild")?.parentSpanId).toBe("child1");
    });
  });

  describe("inferOutcome", () => {
    it("prioritizes explicit SDK signal", () => {
      const trace: TraceGraph = {
        traceId: "tr_1",
        projectId: "proj_1",
        taskType: null,
        outcome: "unknown",
        outcomeSource: null,
        spans: [],
        totalCostUsd: 0,
      };

      const result = inferOutcome({
        trace,
        explicitSuccess: true,
        outcomeEvent: { outcome: "failure" },
        evalRuleResult: false,
      });

      expect(result.outcome).toBe("success");
      expect(result.source).toBe("sdk");
    });

    it("uses outcome event when no SDK signal", () => {
      const trace: TraceGraph = {
        traceId: "tr_1",
        projectId: "proj_1",
        taskType: null,
        outcome: "unknown",
        outcomeSource: null,
        spans: [],
        totalCostUsd: 0,
      };

      const result = inferOutcome({
        trace,
        outcomeEvent: { outcome: "failure" },
        evalRuleResult: true,
      });

      expect(result.outcome).toBe("failure");
      expect(result.source).toBe("event");
    });

    it("uses eval rule when no SDK signal or event", () => {
      const trace: TraceGraph = {
        traceId: "tr_1",
        projectId: "proj_1",
        taskType: null,
        outcome: "unknown",
        outcomeSource: null,
        spans: [],
        totalCostUsd: 0,
      };

      const result = inferOutcome({
        trace,
        evalRuleResult: true,
      });

      expect(result.outcome).toBe("success");
      expect(result.source).toBe("rule");
    });

    it("infers failure when trace has errors", () => {
      const trace: TraceGraph = {
        traceId: "tr_1",
        projectId: "proj_1",
        taskType: null,
        outcome: "unknown",
        outcomeSource: null,
        spans: [],
        totalCostUsd: 0,
      };

      const result = inferOutcome({
        trace,
        hasErrors: true,
      });

      expect(result.outcome).toBe("failure");
      expect(result.source).toBe("inferred");
    });

    it("infers failure when detector hits failure", () => {
      const trace: TraceGraph = {
        traceId: "tr_1",
        projectId: "proj_1",
        taskType: null,
        outcome: "unknown",
        outcomeSource: null,
        spans: [],
        totalCostUsd: 0,
      };

      const result = inferOutcome({
        trace,
        hasFailureDetectorHit: true,
      });

      expect(result.outcome).toBe("failure");
      expect(result.source).toBe("inferred");
    });

    it("infers success when no errors or failures", () => {
      const trace: TraceGraph = {
        traceId: "tr_1",
        projectId: "proj_1",
        taskType: null,
        outcome: "unknown",
        outcomeSource: null,
        spans: [],
        totalCostUsd: 0,
      };

      const result = inferOutcome({
        trace,
        hasErrors: false,
        hasFailureDetectorHit: false,
      });

      expect(result.outcome).toBe("success");
      expect(result.source).toBe("inferred");
    });

    it("handles all signals as false", () => {
      const trace: TraceGraph = {
        traceId: "tr_1",
        projectId: "proj_1",
        taskType: null,
        outcome: "unknown",
        outcomeSource: null,
        spans: [],
        totalCostUsd: 0,
      };

      const result = inferOutcome({
        trace,
        explicitSuccess: false,
      });

      expect(result.outcome).toBe("failure");
      expect(result.source).toBe("sdk");
    });
  });
});
