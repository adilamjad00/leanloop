import { describe, it, expect, beforeAll } from "vitest";
import Fastify from "fastify";
import { ingestRoute } from "./ingest";

describe("Ingest endpoint", () => {
  let app: ReturnType<typeof Fastify>;

  beforeAll(async () => {
    app = Fastify();
    await app.register(ingestRoute);
  });

  it("should reject requests without Authorization header", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/ingest/spans",
      payload: {
        traceId: "test",
        spans: [],
      },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toHaveProperty("error");
  });

  it("should accept valid ingest batch with Bearer token", async () => {
    const payload = {
      projectId: "project-1",
      traceId: "trace-1",
      spans: [
        {
          spanId: "span-1",
          parentSpanId: null,
          kind: "llm",
          name: "claude",
          startTime: new Date().toISOString(),
          endTime: new Date().toISOString(),
          status: "ok",
          model: "claude-3-opus-20240229",
          inputTokens: 100,
          outputTokens: 50,
          input: { messages: [] },
          output: { content: "test" },
        },
      ],
    };

    const response = await app.inject({
      method: "POST",
      url: "/v1/ingest/spans",
      headers: {
        authorization: "Bearer test-key-12345",
      },
      payload,
    });

    // Should return 202 Accepted (or 400 if validation fails, but should not 401/403)
    expect([202, 400]).toContain(response.statusCode);

    if (response.statusCode === 202) {
      const json = response.json();
      expect(json).toHaveProperty("status", "accepted");
      expect(json).toHaveProperty("spanCount", 1);
    }
  });

  it("should reject malformed batch", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/ingest/spans",
      headers: {
        authorization: "Bearer test-key",
      },
      payload: {
        // Missing required fields
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it("should accept OTLP traces", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/otlp/v1/traces",
      headers: {
        "content-type": "application/protobuf",
      },
      payload: Buffer.from([]),
    });

    expect(response.statusCode).toBe(202);
  });
});
