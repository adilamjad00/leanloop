import { createRepos } from "@leanloop/db";

export class SpanQuotaExceededError extends Error {
  readonly limit: number;
  readonly used: number;
  readonly retryAfterSeconds: number;

  constructor(limit: number, used: number, retryAfterSeconds: number) {
    super("Monthly span quota exceeded");
    this.name = "SpanQuotaExceededError";
    this.limit = limit;
    this.used = used;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function currentBillingMonth(now = new Date()): string {
  return now.toISOString().slice(0, 7);
}

function secondsUntilNextMonth(now = new Date()): number {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return Math.max(1, Math.ceil((next.getTime() - now.getTime()) / 1000));
}

/**
 * Hard plan limit (FR-BIL-02). A workspace is rejected before work is queued
 * once the batch would push it past its monthly span quota.
 */
export async function assertSpanQuota(workspaceId: string, incomingSpans: number): Promise<void> {
  const repos = createRepos({ workspaceId });
  const workspace = await repos.getWorkspace();
  const limit = workspace?.spanQuotaMonthly ?? 100_000;
  if (limit <= 0) return; // 0 or negative means unlimited (enterprise contracts)

  const used = await repos.getBillingUsage(currentBillingMonth());
  if (used + incomingSpans > limit) {
    throw new SpanQuotaExceededError(limit, used, secondsUntilNextMonth());
  }
}

export async function recordSpanUsage(workspaceId: string, spanCount: number): Promise<void> {
  if (spanCount <= 0) return;
  await createRepos({ workspaceId }).incrementBillingUsage(currentBillingMonth(), spanCount);
}
