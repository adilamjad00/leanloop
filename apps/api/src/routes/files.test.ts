import { describe, it, expect, vi, beforeAll } from "vitest";
import Fastify from "fastify";
import { filesRoute } from "./files";

describe("Files endpoint", () => {
  let app: ReturnType<typeof Fastify>;

  beforeAll(async () => {
    app = Fastify();
    await app.register(filesRoute);
  });

  it("should request upload URL", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/v1/files/upload/request",
      payload: {
        projectId: "proj-1",
      },
    });

    expect(response.statusCode).toBe(200);
    const json = response.json();
    expect(json).toHaveProperty("uploadId");
    expect(json).toHaveProperty("uploadUrl");
    expect(json).toHaveProperty("expiresAt");
  });

  it("should complete upload", async () => {
    // First get upload URL
    const requestResponse = await app.inject({
      method: "POST",
      url: "/v1/files/upload/request",
      payload: {
        projectId: "proj-1",
      },
    });

    const { uploadId } = requestResponse.json();

    // Complete upload
    const completeResponse = await app.inject({
      method: "POST",
      url: "/v1/files/upload/complete",
      payload: {
        uploadId,
        fileSize: 1024 * 1024, // 1 MB
      },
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
      payload: {
        uploadId: "not-a-uuid",
        fileSize: -100,
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it("should get upload progress", async () => {
    // First get upload URL
    const requestResponse = await app.inject({
      method: "POST",
      url: "/v1/files/upload/request",
      payload: {
        projectId: "proj-1",
      },
    });

    const { uploadId } = requestResponse.json();

    // Get progress
    const progressResponse = await app.inject({
      method: "GET",
      url: `/v1/files/upload/${uploadId}/progress`,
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
      payload: {
        projectId: "proj-1",
      },
    });

    const json = requestResponse.json();
    expect(json.maxFileSize).toBe(200 * 1024 * 1024); // 200 MB
  });
});
