import Fastify from "fastify";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { authPlugin } from "../plugins/auth";
import { filesRoute } from "./files";
import { ingestRoute } from "./ingest";

const fake = vi.hoisted(() => ({
  findKey: vi.fn(),
  run: vi.fn(),
  enqueue: vi.fn(),
  upload: vi.fn(),
}));
vi.mock("@leanloop/db", () => ({ findActiveApiKey: fake.findKey, findWorkspaceSession: vi.fn() }));
vi.mock("../services/ingest", () => ({
  processIngestBatch: fake.run,
  enqueueIngestJob: fake.enqueue,
  incrementUsageCounter: vi.fn(),
}));
vi.mock("../services/usage", () => ({
  assertSpanQuota: vi.fn().mockResolvedValue(undefined),
  SpanQuotaExceededError: class SpanQuotaExceededError extends Error {},
}));
vi.mock("../services/file-upload", () => ({
  maxUploadBytes: 200 * 1024 * 1024,
  createUploadSession: fake.upload,
  completeUpload: vi.fn(),
  getUploadSession: vi.fn(),
  getUploadProgress: vi.fn(),
}));

const projectA = "d78d0020-8303-45ff-846b-197989dac111";
const projectB = "d78d0020-8303-45ff-846b-197989dac222";
const workspaceA = "f78d0020-8303-45ff-846b-197989dac111";
const headers = { authorization: "Bearer test" };
const payload = (projectId: string) => ({
  sdk: { name: "isolation", version: "1" },
  projectId,
  spans: [
    {
      traceId: "trace",
      spanId: "root",
      name: "root",
      kind: "agent",
      status: "ok",
      startTime: "2026-01-01T00:00:00.000Z",
      endTime: "2026-01-01T00:00:01.000Z",
    },
  ],
});

describe("native ingest and upload isolation", () => {
  const app = Fastify();
  beforeAll(async () => {
    await app.register(authPlugin);
    await app.register(ingestRoute);
    await app.register(filesRoute);
    await app.ready();
  });
  afterAll(async () => {
    await app.close();
  });

  it("rejects unrecognized keys", async () => {
    fake.findKey.mockResolvedValueOnce(undefined);
    const result = await app.inject({
      method: "POST",
      url: "/v1/ingest/spans",
      headers,
      payload: payload(projectA),
    });
    expect(result.statusCode).toBe(401);
  });

  it("permits own-project ingest and rejects the other project", async () => {
    fake.findKey.mockResolvedValue({
      projectId: projectA,
      workspaceId: workspaceA,
      scopes: ["ingest"],
    });
    fake.run.mockResolvedValue({});
    fake.enqueue.mockResolvedValue("job");
    const request = (projectId: string) =>
      app.inject({ method: "POST", url: "/v1/ingest/spans", headers, payload: payload(projectId) });
    expect((await request(projectA)).statusCode).toBe(202);
    expect((await request(projectB)).statusCode).toBe(403);
    expect(fake.run).toHaveBeenCalledTimes(1);
    expect(fake.run).toHaveBeenCalledWith(workspaceA, projectA, expect.anything(), undefined);
  });

  it("uses the authenticated project for OpenTelemetry JSON", async () => {
    fake.findKey.mockResolvedValue({
      projectId: projectA,
      workspaceId: workspaceA,
      scopes: ["ingest"],
    });
    fake.run.mockClear();
    const response = await app.inject({
      method: "POST",
      url: "/v1/otlp/v1/traces",
      headers,
      payload: {
        resourceSpans: [
          {
            resource: { attributes: [{ key: "service.name", value: { stringValue: projectB } }] },
            scopeSpans: [
              {
                spans: [
                  {
                    traceId: "otlp-trace",
                    spanId: "otlp-span",
                    name: "test",
                    startTimeUnixNano: "1767225600000000000",
                    endTimeUnixNano: "1767225601000000000",
                  },
                ],
              },
            ],
          },
        ],
      },
    });
    expect(response.statusCode).toBe(202);
    expect(fake.run).toHaveBeenCalledWith(
      workspaceA,
      projectA,
      expect.objectContaining({
        spans: [expect.objectContaining({ traceId: "otlp-trace", spanId: "otlp-span" })],
      }),
      undefined,
    );
  });

  it("does not sign uploads for another project", async () => {
    fake.findKey.mockResolvedValue({
      projectId: projectA,
      workspaceId: workspaceA,
      scopes: ["ingest"],
    });
    const result = await app.inject({
      method: "POST",
      url: "/v1/files/upload/request",
      headers,
      payload: { projectId: projectB },
    });
    expect(result.statusCode).toBe(403);
    expect(fake.upload).not.toHaveBeenCalled();
  });
});
