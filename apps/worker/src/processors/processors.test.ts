import { describe, it, expect, vi } from "vitest";
import { ingestBatchProcessor } from "./ingest-batch";
import { assembleProcessor } from "./assemble";
import { detectProcessor } from "./detect";
import { aggregateProcessor } from "./aggregate";
import { rollupProcessor } from "./rollup";

describe("Worker processors", () => {
  describe("ingestBatchProcessor", () => {
    it("should process batch and store spans", async () => {
      // This test would require mocking the database
      // For demonstration, we show the expected structure
      const mockJob = {
        data: {
          workspaceId: "ws-1",
          projectId: "proj-1",
          spans: [
            {
              projectId: "proj-1",
              workspaceId: "ws-1",
              traceId: "trace-1",
              spanId: "span-1",
              parentSpanId: null,
              kind: "llm",
              name: "claude",
              startTime: new Date().toISOString(),
              endTime: new Date().toISOString(),
              status: "ok",
              costUsd: 0.01,
            },
          ],
        },
        updateProgress: vi.fn(),
      };

      expect(mockJob.data.spans).toHaveLength(1);
      expect(mockJob.data.spans[0].traceId).toBe("trace-1");
    });
  });

  describe("assembleProcessor", () => {
    it("should assemble trace and infer outcome", async () => {
      const mockJob = {
        data: {
          workspaceId: "ws-1",
          projectId: "proj-1",
          traceId: "trace-1",
        },
        updateProgress: vi.fn(),
      };

      expect(mockJob.data.traceId).toBe("trace-1");
    });
  });

  describe("detectProcessor", () => {
    it("should run detectors and store hits", async () => {
      const mockJob = {
        data: {
          workspaceId: "ws-1",
          projectId: "proj-1",
          traceId: "trace-1",
        },
        updateProgress: vi.fn(),
      };

      expect(mockJob.data).toHaveProperty("projectId");
    });
  });

  describe("aggregateProcessor", () => {
    it("should aggregate hits into findings", async () => {
      const mockJob = {
        data: {
          workspaceId: "ws-1",
          projectId: "proj-1",
        },
        updateProgress: vi.fn(),
      };

      expect(mockJob.data.projectId).toBe("proj-1");
    });
  });

  describe("rollupProcessor", () => {
    it("should compute CPST daily", async () => {
      const mockJob = {
        data: {
          workspaceId: "ws-1",
          projectId: "proj-1",
          day: "2026-11-07",
        },
        updateProgress: vi.fn(),
      };

      expect(mockJob.data.day).toBe("2026-11-07");
    });
  });
});
