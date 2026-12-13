import Fastify from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { filesRoute } from "./files";

const services = vi.hoisted(() => ({
  create: vi.fn(),
  complete: vi.fn(),
  session: vi.fn(),
  progress: vi.fn(),
}));
const maxUploadBytes = 200 * 1024 * 1024;

vi.mock("../services/file-upload", () => ({
  maxUploadBytes: 200 * 1024 * 1024,
  createUploadSession: services.create,
  completeUpload: services.complete,
  getUploadSession: services.session,
  getUploadProgress: services.progress,
}));

const uploadId = "d78d0020-8303-45ff-846b-197989dac111";
const projectId = "d78d0020-8303-45ff-846b-197989dac222";
const workspaceId = "d78d0020-8303-45ff-846b-197989dac333";
const headers = { authorization: "Bearer test" };

describe("file uploads", () => {
  const app = Fastify();
  beforeAll(async () => {
    app.addHook("preHandler", async (request) => {
      if (request.headers.authorization === headers.authorization) {
        request.projectKey = {
          workspaceId,
          projectId,
          scopes: ["ingest"],
          project: { payloadMode: "hash_only", redactionRules: [] },
        };
      }
    });
    await app.register(filesRoute);
  });
  afterAll(async () => app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    services.session.mockResolvedValue({ uploadId, projectId, workspaceId });
  });

  it("requires a project key", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/files/upload/request",
      payload: { projectId },
    });
    expect(response.statusCode).toBe(401);
    expect(services.create).not.toHaveBeenCalled();
  });

  it("returns a presigned URL for the authorized project", async () => {
    services.create.mockResolvedValue({
      uploadId,
      uploadUrl: "https://storage.example.test/object",
    });
    const response = await app.inject({
      method: "POST",
      url: "/v1/files/upload/request",
      headers,
      payload: { projectId },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ uploadId, maxFileSize: maxUploadBytes });
    expect(services.create).toHaveBeenCalledWith(projectId, workspaceId);
  });

  it("returns the real queue job ID when completing an upload", async () => {
    services.complete.mockResolvedValue({ uploadId, jobId: uploadId });
    const response = await app.inject({
      method: "POST",
      url: "/v1/files/upload/complete",
      headers,
      payload: { uploadId, fileSize: 50 },
    });
    expect(response.statusCode).toBe(202);
    expect(response.json()).toEqual({ status: "accepted", jobId: uploadId, uploadId });
    expect(services.complete).toHaveBeenCalledWith(uploadId, 50);
  });

  it("rejects oversized files before starting an import", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/files/upload/complete",
      headers,
      payload: { uploadId, fileSize: maxUploadBytes + 1 },
    });
    expect(response.statusCode).toBe(400);
    expect(services.complete).not.toHaveBeenCalled();
  });

  it("returns progress from the queue", async () => {
    services.progress.mockResolvedValue({ status: "active", progress: 48 });
    const response = await app.inject({
      url: `/v1/files/upload/${uploadId}/progress`,
      headers,
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ uploadId, status: "active", progress: 48 });
  });

  it("does not reveal progress from a different workspace", async () => {
    services.session.mockResolvedValue({ uploadId, projectId, workspaceId: uploadId });
    const response = await app.inject({ url: `/v1/files/upload/${uploadId}/progress`, headers });
    expect(response.statusCode).toBe(404);
    expect(services.progress).not.toHaveBeenCalled();
  });
});
