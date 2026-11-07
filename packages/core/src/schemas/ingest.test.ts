import { describe, expect, it } from "vitest";

import { validateIngestBatch } from "./ingest";

describe("ingest schema", () => {
  describe("validateIngestBatch", () => {
    it("accepts valid batch with llm span", () => {
      const batch = {
        sdk: { name: "leanloop-ts", version: "0.1.0" },
        environment: "production",
        spans: [
          {
            traceId: "tr_123",
            spanId: "sp_1",
            parentSpanId: null,
            kind: "llm",
            name: "plan",
            startTime: "2026-11-07T10:00:00.000Z",
            endTime: "2026-11-07T10:00:01.000Z",
            status: "ok",
            provider: "anthropic",
            model: "claude-3-sonnet",
            usage: { inputTokens: 100, outputTokens: 50 },
            costUsd: 0.001,
            attributes: {},
          },
        ],
      };
      const result = validateIngestBatch(batch);
      expect(result.errors).toHaveLength(0);
      expect(result.batch).toBeDefined();
    });

    it("accepts valid batch with tool span", () => {
      const batch = {
        sdk: { name: "leanloop-ts", version: "0.1.0" },
        spans: [
          {
            traceId: "tr_123",
            spanId: "sp_1",
            parentSpanId: null,
            kind: "tool",
            name: "search",
            startTime: "2026-11-07T10:00:00.000Z",
            endTime: "2026-11-07T10:00:01.000Z",
            status: "ok",
            costUsd: 0.0,
            attributes: {},
          },
        ],
      };
      const result = validateIngestBatch(batch);
      expect(result.errors).toHaveLength(0);
    });

    it("accepts batch without optional fields", () => {
      const batch = {
        sdk: { name: "test-sdk", version: "1.0.0" },
        spans: [
          {
            traceId: "tr_123",
            spanId: "sp_1",
            kind: "agent",
            name: "support-agent",
            startTime: "2026-11-07T10:00:00.000Z",
            endTime: "2026-11-07T10:00:01.000Z",
            status: "ok",
            costUsd: 0.0,
            attributes: {},
          },
        ],
      };
      const result = validateIngestBatch(batch);
      expect(result.errors).toHaveLength(0);
    });

    it("rejects batch with missing required fields", () => {
      const batch = {
        sdk: { name: "test-sdk", version: "1.0.0" },
        spans: [
          {
            traceId: "tr_123",
            spanId: "sp_1",
            kind: "llm",
            // missing name, startTime, endTime, status, costUsd, attributes
          },
        ],
      };
      const result = validateIngestBatch(batch);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.batch).toBeNull();
    });

    it("rejects batch with empty spans", () => {
      const batch = {
        sdk: { name: "test-sdk", version: "1.0.0" },
        spans: [],
      };
      const result = validateIngestBatch(batch);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it("rejects batch with too many spans", () => {
      const spans = [];
      for (let i = 0; i < 5001; i++) {
        spans.push({
          traceId: "tr_123",
          spanId: `sp_${i}`,
          kind: "llm",
          name: "test",
          startTime: "2026-11-07T10:00:00.000Z",
          endTime: "2026-11-07T10:00:01.000Z",
          status: "ok",
          costUsd: 0.0,
          attributes: {},
        });
      }
      const batch = {
        sdk: { name: "test-sdk", version: "1.0.0" },
        spans,
      };
      const result = validateIngestBatch(batch);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it("rejects invalid span kind for llm span with usage", () => {
      const batch = {
        sdk: { name: "test-sdk", version: "1.0.0" },
        spans: [
          {
            traceId: "tr_123",
            spanId: "sp_1",
            parentSpanId: null,
            kind: "unknown_kind" as unknown,
            name: "test",
            startTime: "2026-11-07T10:00:00.000Z",
            endTime: "2026-11-07T10:00:01.000Z",
            status: "ok",
            costUsd: 0.0,
            attributes: {},
          },
        ],
      };
      const result = validateIngestBatch(batch);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it("rejects invalid status", () => {
      const batch = {
        sdk: { name: "test-sdk", version: "1.0.0" },
        spans: [
          {
            traceId: "tr_123",
            spanId: "sp_1",
            kind: "llm",
            name: "test",
            startTime: "2026-11-07T10:00:00.000Z",
            endTime: "2026-11-07T10:00:01.000Z",
            status: "invalid_status",
            costUsd: 0.0,
            attributes: {},
          },
        ],
      };
      const result = validateIngestBatch(batch);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it("rejects invalid timestamp format", () => {
      const batch = {
        sdk: { name: "test-sdk", version: "1.0.0" },
        spans: [
          {
            traceId: "tr_123",
            spanId: "sp_1",
            kind: "llm",
            name: "test",
            startTime: "not-a-date",
            endTime: "2026-11-07T10:00:01.000Z",
            status: "ok",
            costUsd: 0.0,
            attributes: {},
          },
        ],
      };
      const result = validateIngestBatch(batch);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it("provides path information in errors", () => {
      const batch = {
        sdk: { name: "test-sdk" }, // missing version
        spans: [
          {
            traceId: "tr_123",
            spanId: "sp_1",
            kind: "llm",
            name: "test",
            startTime: "2026-11-07T10:00:00.000Z",
            endTime: "2026-11-07T10:00:01.000Z",
            status: "ok",
            costUsd: 0.0,
            attributes: {},
          },
        ],
      };
      const result = validateIngestBatch(batch);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain("sdk");
    });
  });
});
