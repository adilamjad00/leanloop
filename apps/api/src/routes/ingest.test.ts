import Fastify, { type FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ingestRoute } from "./ingest";

const projectId = "f78d0020-8303-45ff-846b-197989dac111";
const workspaceId = "d78d0020-8303-45ff-846b-197989dac111";

const fake = vi.hoisted(() => {
  class SpanQuotaExceededError extends Error {
    limit: number;
    used: number;
    retryAfterSeconds: number;
    constructor(limit: number, used: number, retryAfterSeconds: number) {
      super("Monthly span quota exceeded");
      this.name = "SpanQuotaExceededError";
      this.limit = limit;
      this.used = used;
      this.retryAfterSeconds = retryAfterSeconds;
    }
  }
  return {
    quota: vi.fn(),
    process: vi.fn(),
    enqueue: vi.fn(),
    increment: vi.fn(),
    SpanQuotaExceededError,
  };
});

vi.mock("../services/ingest", () => ({
  processIngestBatch: fake.process,
  enqueueIngestJob: fake.enqueue,
  incrementUsageCounter: fake.increment,
}));
vi.mock("../services/usage", () => ({
  assertSpanQuota: fake.quota,
  SpanQuotaExceededError: fake.SpanQuotaExceededError,
}));

const headers = { authorization: "Bearer test-key" };

const stubAuth = fp(async (app: FastifyInstance) => {
  app.decorateRequest("projectKey", null);
  app.addHook("preHandler", async (request, reply) => {
    if (!request.headers.authorization) {
      return reply.code(401).send({ error: "Bearer authorization required" });
    }
    request.projectKey = {
      workspaceId,
      projectId,
      scopes: ["ingest"],
      project: { payloadMode: "truncated", redactionRules: [] },
    };
  });
});

const validSpan = {
  traceId: "trace-1",
  spanId: "span-1",
  parentSpanId: null,
  kind: "llm",
  name: "claude",
  startTime: new Date().toISOString(),
  endTime: new Date().toISOString(),
  status: "ok",
  model: "claude-3-opus-20240229",
  usage: { inputTokens: 100, outputTokens: 50 },
  attributes: {},
};

const validBatch = {
  sdk: { name: "test", version: "1" },
  spans: [validSpan],
};

describe("Ingest endpoint", () => {
  let app: ReturnType<typeof Fastify>;

  beforeAll(async () => {
    app = Fastify();
    await app.register(stubAuth);
    await app.register(ingestRoute);
  });

  beforeEach(() => {
    fake.quota.mockReset().mockResolvedValue(undefined);
    fake.process.mockReset().mockResolvedValue({
      workspaceId,
      projectId,
      traceId: "trace-1",
      spans: [],
    });
    fake.enqueue.mockReset().mockResolvedValue("job-1");
    fake.increment.mockReset().mockResolvedValue(undefined);
  });

  it("should reject requests without Authorization header", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/ingest/spans",
      payload: validBatch,
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toHaveProperty("error");
  });

  it("should reject malformed batch", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/ingest/spans",
      headers,
      payload: {},
    });

    expect(response.statusCode).toBe(400);
  });

  it("should accept a valid native batch", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/ingest/spans",
      headers,
      payload: validBatch,
    });

    expect(response.statusCode).toBe(202);
    const json = response.json();
    expect(json).toHaveProperty("status", "accepted");
    expect(json).toHaveProperty("spanCount", 1);
  });

  it("should return 429 with Retry-After when the span quota is exceeded", async () => {
    fake.quota.mockRejectedValueOnce(new fake.SpanQuotaExceededError(100_000, 100_000, 86_400));

    const response = await app.inject({
      method: "POST",
      url: "/v1/ingest/spans",
      headers,
      payload: validBatch,
    });

    expect(response.statusCode).toBe(429);
    expect(response.headers["retry-after"]).toBe("86400");
    expect(response.json()).toMatchObject({
      error: "Monthly span quota exceeded",
      limit: 100_000,
      used: 100_000,
    });
    expect(fake.enqueue).not.toHaveBeenCalled();
  });

  it("rejects OTLP protobuf, which is not supported yet", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/otlp/v1/traces",
      headers: { ...headers, "content-type": "application/protobuf" },
      payload: Buffer.from([]),
    });

    expect(response.statusCode).toBe(415);
  });
});
