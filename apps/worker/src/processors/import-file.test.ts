import type { Job } from "bullmq";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type ImportFileJob, importFileProcessor } from "./import-file";

const mocks = vi.hoisted(() => ({
  getProject: vi.fn(),
  s3: vi.fn(),
  prepare: vi.fn(),
  persist: vi.fn(),
  quota: vi.fn(),
  usage: vi.fn(),
}));

vi.mock("@leanloop/db", () => ({ createRepos: () => ({ getProject: mocks.getProject }) }));
vi.mock("@leanloop/ingest/storage", () => ({
  bucketName: "test-bucket",
  s3Client: { send: mocks.s3 },
}));
vi.mock("@leanloop/ingest/batch", () => ({ processIngestBatch: mocks.prepare }));
vi.mock("@leanloop/ingest/usage", () => ({
  assertSpanQuota: mocks.quota,
  recordSpanUsage: mocks.usage,
}));
vi.mock("./ingest-batch", () => ({ persistIngestBatch: mocks.persist }));

const jobData = {
  workspaceId: "workspace",
  projectId: "project",
  uploadId: "upload",
  s3Key: "uploads/project/upload/traces.jsonl",
  etag: '"etag"',
  versionId: "version",
};

describe("importFileProcessor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getProject.mockResolvedValue({ payloadMode: "hash_only" });
    mocks.prepare.mockResolvedValue({ prepared: true });
    mocks.persist.mockResolvedValue({ insertedCount: 1 });
  });

  it("decodes split UTF-8, skips malformed rows, and persists progress", async () => {
    const span = {
      traceId: "trace",
      spanId: "span",
      kind: "agent",
      name: "résumé",
      status: "ok",
      startTime: "2026-12-11T12:00:00.000Z",
      endTime: "2026-12-11T12:00:01.000Z",
    };
    const bytes = Buffer.from(`${JSON.stringify(span)}\r\n{invalid`);
    const split = bytes.indexOf(Buffer.from("é")) + 1;
    const body = async function* () {
      yield bytes.subarray(0, split);
      yield bytes.subarray(split);
    };
    mocks.s3.mockResolvedValue({ Body: body(), ContentLength: bytes.length });
    const updateProgress = vi.fn();
    const job = {
      data: { ...jobData, fileSize: bytes.length },
      updateProgress,
    } as unknown as Job<ImportFileJob>;

    expect(await importFileProcessor(job)).toEqual({
      lineCount: 2,
      successCount: 1,
      errorCount: 1,
      bytesProcessed: bytes.length,
    });
    expect(mocks.s3.mock.calls[0]?.[0].input).toMatchObject({
      VersionId: "version",
      IfMatch: '"etag"',
    });
    expect(mocks.prepare.mock.calls[0]?.[2].spans[0].name).toBe("résumé");
    expect(mocks.quota).toHaveBeenCalledWith("workspace", 1);
    expect(mocks.usage).toHaveBeenCalledWith("workspace", 1);
    expect(updateProgress.mock.calls).toEqual([[99], [100]]);
  });

  it("does not read an object from another project", async () => {
    const job = {
      data: { ...jobData, s3Key: "uploads/other/upload/traces.jsonl", fileSize: 10 },
    } as Job<ImportFileJob>;

    await expect(importFileProcessor(job)).rejects.toThrow("Invalid import project or object");
    expect(mocks.s3).not.toHaveBeenCalled();
  });
});
