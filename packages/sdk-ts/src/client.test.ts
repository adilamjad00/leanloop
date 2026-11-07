import { describe, it, expect, vi } from "vitest";
import { LeanLoopClient } from "./client";

describe("LeanLoopClient", () => {
  it("should initialize with config", () => {
    const client = new LeanLoopClient({
      apiKey: "test-key",
      projectId: "proj-1",
    });

    expect(client).toBeDefined();
  });

  it("should record spans and batch them", async () => {
    const client = new LeanLoopClient({
      apiKey: "test-key",
      projectId: "proj-1",
      batchSize: 2,
      batchIntervalMs: 100,
    });

    client.recordSpan({
      traceId: "trace-1",
      spanId: "span-1",
      kind: "llm",
      name: "chat",
      startTime: new Date(),
      status: "ok",
      model: "gpt-4",
    });

    client.recordSpan({
      traceId: "trace-1",
      spanId: "span-2",
      kind: "tool",
      name: "search",
      startTime: new Date(),
      status: "ok",
    });

    await client.shutdown();
  });

  it("should not throw on network errors", async () => {
    const client = new LeanLoopClient({
      apiKey: "test-key",
      projectId: "proj-1",
      baseUrl: "http://invalid-host",
    });

    // Should not throw even if network fails
    client.recordSpan({
      traceId: "trace-1",
      spanId: "span-1",
      kind: "llm",
      name: "chat",
      startTime: new Date(),
      status: "ok",
    });

    await client.flush();
    await client.shutdown();
  });

  it("should respect enabled flag", () => {
    const client = new LeanLoopClient({
      apiKey: "test-key",
      projectId: "proj-1",
      enabled: false,
    });

    // Should silently skip recording
    client.recordSpan({
      traceId: "trace-1",
      spanId: "span-1",
      kind: "llm",
      name: "chat",
      startTime: new Date(),
      status: "ok",
    });
  });
});
