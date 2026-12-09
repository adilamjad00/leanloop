import { afterEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@aws-sdk/client-s3", async (original) => ({
  ...(await original<typeof import("@aws-sdk/client-s3")>()),
  S3Client: class {
    send = mock.send;
  },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  mock.send.mockReset();
});

describe("object retention", () => {
  it("deletes object versions and markers for the requested key only", async () => {
    vi.stubEnv("S3_BUCKET", "retention-test");
    mock.send
      .mockResolvedValueOnce({
        Versions: [
          { Key: "payloads/a/file", VersionId: "v1" },
          { Key: "payloads/a/file-extra", VersionId: "v2" },
        ],
        DeleteMarkers: [{ Key: "payloads/a/file", VersionId: "m1" }],
      })
      .mockResolvedValueOnce({});
    const { deleteTracePayloads } = await import("./retention-storage");
    await deleteTracePayloads(["payloads/a/file"]);
    expect(mock.send.mock.calls[1]?.[0].input.Delete.Objects).toEqual([
      { Key: "payloads/a/file", VersionId: "v1" },
      { Key: "payloads/a/file", VersionId: "m1" },
    ]);
  });

  it("fails closed for an incomplete deletion or a missing bucket", async () => {
    vi.stubEnv("S3_BUCKET", "");
    const withoutBucket = await import("./retention-storage");
    await expect(withoutBucket.deleteProjectObjects("project", true)).rejects.toThrow("S3_BUCKET");

    vi.resetModules();
    vi.stubEnv("S3_BUCKET", "retention-test");
    mock.send
      .mockResolvedValueOnce({ Versions: [{ Key: "payloads/project/item", VersionId: "v1" }] })
      .mockResolvedValueOnce({ Errors: [{ Code: "AccessDenied" }] });
    const withBucket = await import("./retention-storage");
    await expect(withBucket.deleteProjectObjects("project", true)).rejects.toThrow(
      "incomplete purge",
    );
  });
});
