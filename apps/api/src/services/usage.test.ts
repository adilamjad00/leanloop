import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  SpanQuotaExceededError,
  assertSpanQuota,
  currentBillingMonth,
  recordSpanUsage,
} from "./usage";

const workspaceId = "f78d0020-8303-45ff-846b-197989dac111";

const fake = vi.hoisted(() => ({
  repos: {
    getWorkspace: vi.fn(),
    getBillingUsage: vi.fn(),
    incrementBillingUsage: vi.fn(),
  },
  createRepos: vi.fn(),
}));

vi.mock("@leanloop/db", () => ({ createRepos: fake.createRepos }));

describe("span quota", () => {
  beforeEach(() => {
    fake.createRepos.mockReset().mockReturnValue(fake.repos);
    fake.repos.getWorkspace.mockReset().mockResolvedValue({ spanQuotaMonthly: 1_000 });
    fake.repos.getBillingUsage.mockReset().mockResolvedValue(0);
    fake.repos.incrementBillingUsage.mockReset().mockResolvedValue(undefined);
  });

  it("formats the billing month as YYYY-MM", () => {
    expect(currentBillingMonth(new Date("2026-12-08T10:00:00Z"))).toBe("2026-12");
  });

  it("accepts a batch that fits the quota", async () => {
    fake.repos.getBillingUsage.mockResolvedValue(900);

    await expect(assertSpanQuota(workspaceId, 100)).resolves.toBeUndefined();
  });

  it("rejects a batch that would exceed the quota", async () => {
    fake.repos.getBillingUsage.mockResolvedValue(950);

    await expect(assertSpanQuota(workspaceId, 100)).rejects.toBeInstanceOf(SpanQuotaExceededError);
  });

  it("reports limit, usage and retry window on rejection", async () => {
    fake.repos.getBillingUsage.mockResolvedValue(1_000);

    try {
      await assertSpanQuota(workspaceId, 1);
      throw new Error("expected the quota check to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(SpanQuotaExceededError);
      if (!(error instanceof SpanQuotaExceededError)) throw error;
      expect(error.limit).toBe(1_000);
      expect(error.used).toBe(1_000);
      expect(error.retryAfterSeconds).toBeGreaterThan(0);
    }
  });

  it("treats a non-positive quota as unlimited", async () => {
    fake.repos.getWorkspace.mockResolvedValue({ spanQuotaMonthly: 0 });

    await expect(assertSpanQuota(workspaceId, 1_000_000)).resolves.toBeUndefined();
  });

  it("records accepted spans for the current month", async () => {
    await recordSpanUsage(workspaceId, 42);

    expect(fake.repos.incrementBillingUsage).toHaveBeenCalledWith(currentBillingMonth(), 42);
  });

  it("ignores empty usage updates", async () => {
    await recordSpanUsage(workspaceId, 0);

    expect(fake.repos.incrementBillingUsage).not.toHaveBeenCalled();
  });
});
