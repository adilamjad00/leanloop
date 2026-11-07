import { describe, expect, it } from "vitest";

import type { SpanNode } from "../types/trace";

import { batchComputeCosts, computeCost, sumCosts } from "./cost";

const now = new Date("2025-06-01T00:00:00Z");

function createLlmSpan(overrides?: Partial<SpanNode>): SpanNode {
  const base: SpanNode = {
    spanId: "sp_1",
    parentSpanId: null,
    kind: "llm",
    name: "test",
    startTime: now.getTime(),
    endTime: new Date(now.getTime() + 1000).getTime(),
    status: "ok",
    model: "claude-opus-5-5",
    provider: "anthropic",
    inputTokens: 1000,
    outputTokens: 100,
    costUsd: null,
    attributes: {},
  };
  return { ...base, ...overrides } as SpanNode;
}

function createNonLlmSpan(): SpanNode {
  return {
    spanId: "sp_2",
    parentSpanId: null,
    kind: "tool",
    name: "search",
    startTime: now.getTime(),
    endTime: new Date(now.getTime() + 500).getTime(),
    status: "ok",
    costUsd: null,
    attributes: {},
  };
}

describe("cost", () => {
  describe("computeCost", () => {
    it("returns provided cost if already set", () => {
      const span = createLlmSpan({ costUsd: 0.5 });
      const result = computeCost(span);
      expect(result.costUsd).toBe(0.5);
      expect(result.source).toBe("provided");
    });

    it("returns zero cost for non-llm spans", () => {
      const span = createNonLlmSpan();
      const result = computeCost(span);
      expect(result.costUsd).toBe(0);
      expect(result.source).toBe("non-llm");
    });

    it("returns unknown source for unrecognized models", () => {
      const span = createLlmSpan({ model: "unknown-model" });
      const result = computeCost(span);
      expect(result.costUsd).toBeNull();
      expect(result.source).toBe("unknown");
    });

    it("computes cost for recognized models", () => {
      const span = createLlmSpan();
      const result = computeCost(span, now);
      expect(result.costUsd).toBeGreaterThan(0);
      expect(result.source).toBe("anthropic");
    });

    it("handles input tokens correctly", () => {
      const span = createLlmSpan({ inputTokens: 1_000_000 });
      const result = computeCost(span, now);
      // 1M input tokens * $15 per 1M = $15
      expect(result.costUsd).toBeGreaterThanOrEqual(15);
    });

    it("handles output tokens correctly", () => {
      const span = createLlmSpan({ inputTokens: 0, outputTokens: 1_000_000 });
      const result = computeCost(span, now);
      // 1M output tokens * $75 per 1M = $75
      expect(result.costUsd).toBeGreaterThanOrEqual(75);
    });

    it("handles cache write tokens", () => {
      const span = createLlmSpan({
        inputTokens: 1_000_000,
        outputTokens: 0,
        cacheWriteTokens: 1_000_000,
      });
      const result = computeCost(span, now);
      // 1M input * $15 + 1M cache write * $20 = $35
      expect(result.costUsd).toBeGreaterThanOrEqual(35);
    });

    it("handles cache read tokens", () => {
      const span = createLlmSpan({
        inputTokens: 1_000_000,
        outputTokens: 0,
        cacheReadTokens: 1_000_000,
      });
      const result = computeCost(span, now);
      // 1M input * $15 + 1M cache read * $1.5 = $16.5
      expect(result.costUsd).toBeGreaterThanOrEqual(16);
    });

    it("handles reasoning tokens", () => {
      const span = createLlmSpan({
        inputTokens: 0,
        outputTokens: 0,
        reasoningTokens: 1_000_000,
      });
      const result = computeCost(span, now);
      // Use output price for reasoning: 1M * $75 per 1M = $75
      expect(result.costUsd).toBeGreaterThanOrEqual(75);
    });

    it("combines input, output, and cache costs", () => {
      const span = createLlmSpan({
        inputTokens: 1000,
        outputTokens: 100,
        cacheReadTokens: 500,
        cacheWriteTokens: 250,
      });
      const result = computeCost(span, now);
      expect(result.costUsd).toBeGreaterThan(0);
      expect(result.source).toBe("anthropic");
    });

    it("handles different models", () => {
      const models: string[] = ["claude-opus-5-5", "gpt-4o", "gemini-2-flash"];

      for (const model of models) {
        const span = createLlmSpan({ model });
        const result = computeCost(span, now);
        if (result.costUsd !== null) {
          expect(result.costUsd).toBeGreaterThan(0);
        }
        expect(result.source).not.toBe("unknown");
      }
    });

    it("respects effective date", () => {
      const span = createLlmSpan({ model: "claude-opus-5-5" });
      const beforeEffective = new Date("2025-05-01T00:00:00Z");
      const result = computeCost(span, beforeEffective);
      expect(result.source).toBe("not-effective");
    });

    it("rounds to 6 decimal places", () => {
      const span = createLlmSpan({ inputTokens: 1, outputTokens: 1 });
      const result = computeCost(span, now);
      const costStr = String(result.costUsd);
      const decimals = costStr.split(".")[1]?.length || 0;
      expect(decimals).toBeLessThanOrEqual(6);
    });

    it("returns zero for missing tokens", () => {
      const span: SpanNode = {
        spanId: "sp",
        parentSpanId: null,
        kind: "llm",
        name: "test",
        startTime: now.getTime(),
        endTime: now.getTime() + 1000,
        status: "ok",
        model: "gpt-4o",
        costUsd: null,
        attributes: {},
      };
      const result = computeCost(span, now);
      expect(result.costUsd).toBe(0);
    });

    it("handles normalized model IDs with provider prefix", () => {
      const span = createLlmSpan({ model: "anthropic/claude-opus-5-5" });
      const result = computeCost(span, now);
      expect(result.costUsd).toBeGreaterThan(0);
      expect(result.source).toBe("anthropic");
    });
  });

  describe("batchComputeCosts", () => {
    it("processes multiple spans", () => {
      const span1 = createLlmSpan({ model: "claude-opus-5-5" });
      const span2 = createLlmSpan({ model: "gpt-4o" });
      const span3 = createNonLlmSpan();
      const results = batchComputeCosts([span1, span2, span3], now);
      expect(results).toHaveLength(3);

      const [result1, result2, result3] = results;
      expect(result1).toBeDefined();
      expect(result1?.costUsd).toBeDefined();
      expect(result2).toBeDefined();
      expect(result2?.costUsd).toBeDefined();
      expect(result3).toBeDefined();
      expect(result3?.costUsd).toBe(0);
    });
  });

  describe("sumCosts", () => {
    it("sums costs from multiple spans", () => {
      const spans = [
        createLlmSpan({ inputTokens: 1_000_000, outputTokens: 0, model: "gpt-4o" }),
        createLlmSpan({ inputTokens: 1_000_000, outputTokens: 0, model: "gpt-4o" }),
      ];
      const total = sumCosts(spans, now);
      // 2M input tokens * $5 per 1M = $10
      expect(total).toBeGreaterThanOrEqual(10);
    });

    it("ignores unknown models in sum", () => {
      const spans = [
        createLlmSpan({ model: "gpt-4o", inputTokens: 1_000_000, outputTokens: 0 }),
        createLlmSpan({ model: "unknown-model", inputTokens: 1_000_000, outputTokens: 0 }),
      ];
      const total = sumCosts(spans, now);
      // Only the gpt-4o span should count
      expect(total).toBeGreaterThan(0);
      expect(total).toBeLessThan(10);
    });

    it("returns zero for empty span list", () => {
      expect(sumCosts([], now)).toBe(0);
    });
  });
});
