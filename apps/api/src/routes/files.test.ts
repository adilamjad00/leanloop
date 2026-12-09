import Fastify, { type FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import { beforeAll, describe, expect, it } from "vitest";
import { filesRoute } from "./files";

const projectId = "proj-1";
const headers = { authorization: "Bearer test-key" };

async function stubAuth(app: FastifyInstance) {
  app.decorateRequest("projectKey", null);
  app.addHook("preHandler", async (request) => {
    if (!request.headers.authorization) return;
    request.projectKey = {
      workspaceId: "ws-1",
      projectId,
      scopes: ["ingest"],
      project: { payloadMode: "truncated", redactionRules: [] },
    };
  });
}

const authPluginUnderTest = fp(stubAuth);

describe("Files endpoint", () => {
  let app: ReturnType<typeof Fastify>;

  beforeAll(async () => {
    app = Fastify();
    await app.register(authPluginUnderTest);
    await app.register(filesRoute);
  });

  it("should request upload URL", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/files/upload/request",
      headers,
      payload: { projectId },
    });

    expect(response.statusCode).toBe(200);
    const json = response.json();
    expect(json).toHaveProperty("uploadId");
    expect(json).toHaveProperty("uploadUrl");
    expect(json).toHaveProperty("expiresAt");
  });

  it("should complete upload", async () => {
    const requestResponse = await app.inject({
      method: "POST",
      url: "/v1/files/upload/request",
      headers,
      payload: { projectId },
    });

    const { uploadId } = requestResponse.json();

    const completeResponse = await app.inject({
      method: "POST",
      url: "/v1/files/upload/complete",
      headers,
      payload: { uploadId, fileSize: 1024 * 1024 },
    });

    expect(completeResponse.statusCode).toBe(202);
    const json = completeResponse.json();
    expect(json).toHaveProperty("status", "accepted");
    expect(json).toHaveProperty("jobId");
  });

  it("should reject invalid complete request", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/files/upload/complete",
      headers,
      payload: { uploadId: "not-a-uuid", fileSize: -100 },
    });

    expect(response.statusCode).toBe(400);
  });

  it("should reject requests without an ingest key", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/files/upload/request",
      payload: { projectId },
    });

    expect(response.statusCode).toBe(401);
  });

  it("should get upload progress", async () => {
    const requestResponse = await app.inject({
      method: "POST",
      url: "/v1/files/upload/request",
      headers,
      payload: { projectId },
    });

    const { uploadId } = requestResponse.json();

    const progressResponse = await app.inject({
      method: "GET",
      url: `/v1/files/upload/${uploadId}/progress`,
      headers,
    });

    expect(progressResponse.statusCode).toBe(200);
    const json = progressResponse.json();
    expect(json).toHaveProperty("uploadId", uploadId);
    expect(json).toHaveProperty("status", "pending");
    expect(json).toHaveProperty("progress", 0);
  });

  it("should handle large file size limits", async () => {
    const requestResponse = await app.inject({
      method: "POST",
      url: "/v1/files/upload/request",
      headers,
      payload: { projectId },
    });

    const json = requestResponse.json();
    expect(json.maxFileSize).toBe(200 * 1024 * 1024);
  });
});
