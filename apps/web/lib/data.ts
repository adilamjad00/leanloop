import {
  apiKeys,
  billingInvoices,
  billingSubscriptions,
  billingUsage,
  detectorHits,
  findings,
  getDb,
  members,
  organizations,
  projects,
  replayExperiments,
  replayPairs,
  spans,
  traces,
  workspaces,
} from "@leanloop/db";
import { and, asc, desc, eq, gte, ilike, inArray, or, sql } from "drizzle-orm";
import { cache } from "react";
import { getWorkspaceSession } from "./session";

export type WorkspaceContext = {
  workspaceId: string;
  workspaceName: string;
  slug: string;
  plan: string;
  spanQuotaMonthly: number;
  role: string;
};

export type DayPoint = {
  date: string;
  traces: number;
  cost: number;
  success: number;
  failure: number;
};

export type TaskRow = {
  taskType: string;
  traces: number;
  successRate: number;
  avgCost: number;
  totalCost: number;
};

export type ModelRow = {
  model: string;
  calls: number;
  cost: number;
  errorRate: number;
};

export type Overview = {
  connected: boolean;
  kpis: {
    cpst: number;
    cpstDelta: number;
    spend30d: number;
    spendDelta: number;
    successRate: number;
    successDelta: number;
    avoidableMonthly: number;
    avoidableDelta: number;
  };
  counts: {
    traces30d: number;
    traces7d: number;
    spans30d: number;
    successful30d: number;
    failures30d: number;
    openFindings: number;
    projects: number;
  };
  activity: {
    onlineNow: number;
    runningSessions: number;
    requestsPerMin: number;
    avgSessionMs: number;
    healthyProjects: number;
  };
  series: DayPoint[];
  tasks: TaskRow[];
  models: ModelRow[];
};

export const EMPTY_OVERVIEW: Overview = {
  connected: false,
  kpis: {
    cpst: 0,
    cpstDelta: 0,
    spend30d: 0,
    spendDelta: 0,
    successRate: 0,
    successDelta: 0,
    avoidableMonthly: 0,
    avoidableDelta: 0,
  },
  counts: {
    traces30d: 0,
    traces7d: 0,
    spans30d: 0,
    successful30d: 0,
    failures30d: 0,
    openFindings: 0,
    projects: 0,
  },
  activity: {
    onlineNow: 0,
    runningSessions: 0,
    requestsPerMin: 0,
    avgSessionMs: 0,
    healthyProjects: 0,
  },
  series: [],
  tasks: [],
  models: [],
};

const DAY_MS = 86_400_000;

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function pctDelta(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100;
  return ((current - previous) / previous) * 100;
}

/** Resolves the workspace that the dashboard should display. */
export const getWorkspaceContext = cache(async (): Promise<WorkspaceContext | null> => {
  const session = await getWorkspaceSession();
  if (!session) return null;
  const [workspace] = await getDb()
    .select({
      workspaceId: workspaces.id,
      workspaceName: organizations.name,
      slug: organizations.slug,
      plan: workspaces.plan,
      spanQuotaMonthly: workspaces.spanQuotaMonthly,
      role: members.role,
    })
    .from(members)
    .innerJoin(workspaces, eq(members.organizationId, workspaces.id))
    .innerJoin(organizations, eq(workspaces.id, organizations.id))
    .where(and(eq(members.userId, session.userId), eq(workspaces.id, session.workspaceId)))
    .orderBy(asc(members.createdAt), asc(workspaces.id))
    .limit(1);
  return workspace ?? null;
});

export async function getOverview(workspaceId: string): Promise<Overview> {
  try {
    const db = getDb();
    const now = new Date();
    const from = new Date(now.getTime() - 30 * DAY_MS);
    const from7 = new Date(now.getTime() - 7 * DAY_MS);
    const from14 = new Date(now.getTime() - 14 * DAY_MS);

    const [traceRows, spanAgg, findingRows, projectRows] = await Promise.all([
      db
        .select({
          taskType: traces.taskType,
          agentName: traces.agentName,
          costUsd: traces.totalCostUsd,
          outcome: traces.outcome,
          models: traces.models,
          durationMs: traces.durationMs,
          firstSeenAt: traces.firstSeenAt,
        })
        .from(traces)
        .where(and(eq(traces.workspaceId, workspaceId), gte(traces.firstSeenAt, from)))
        .orderBy(desc(traces.firstSeenAt))
        .limit(20000),
      db
        .select({
          model: spans.model,
          calls: sql<number>`count(*)::int`,
          errors: sql<number>`sum(case when ${spans.status} = 'error' then 1 else 0 end)::int`,
          cost: sql<number>`coalesce(sum(${spans.costUsd}), 0)::float`,
        })
        .from(spans)
        .where(and(eq(spans.workspaceId, workspaceId), gte(spans.startTime, from)))
        .groupBy(spans.model),
      db
        .select({
          status: findings.status,
          estMonthlySavingsUsd: findings.estMonthlySavingsUsd,
          wastedCost7dUsd: findings.wastedCost7dUsd,
        })
        .from(findings)
        .where(eq(findings.workspaceId, workspaceId)),
      db.select({ id: projects.id }).from(projects).where(eq(projects.workspaceId, workspaceId)),
    ]);

    const all = traceRows.map((row) => ({
      taskType: row.taskType ?? "unclassified",
      agent: row.agentName ?? "unassigned",
      cost: Number(row.costUsd ?? 0),
      success: row.outcome === "success",
      failure: row.outcome === "failure",
      models: row.models ?? [],
      durationMs: row.durationMs ?? 0,
      at: row.firstSeenAt,
    }));

    const within = (days: number) =>
      all.filter((t) => t.at >= new Date(now.getTime() - days * DAY_MS));
    const last7 = within(7);
    const prev7 = all.filter((t) => t.at < from7 && t.at >= from14);

    const sumCost = (rows: typeof all) => rows.reduce((acc, r) => acc + r.cost, 0);
    const successCount = (rows: typeof all) => rows.filter((r) => r.success).length;

    const cpstOf = (rows: typeof all) => {
      const wins = successCount(rows);
      return wins === 0 ? 0 : sumCost(rows) / wins;
    };
    const rateOf = (rows: typeof all) =>
      rows.length === 0 ? 0 : (successCount(rows) / rows.length) * 100;

    const open = findingRows.filter((f) => f.status === "open" || f.status === "accepted");
    const avoidable = open.reduce((acc, f) => acc + Number(f.estMonthlySavingsUsd ?? 0), 0);
    const avoidablePrev = findingRows
      .filter((f) => f.status === "fixed" || f.status === "verified")
      .reduce((acc, f) => acc + Number(f.estMonthlySavingsUsd ?? 0), 0);

    const dayBuckets = new Map<string, DayPoint>();
    for (let i = 29; i >= 0; i -= 1) {
      const key = dayKey(new Date(now.getTime() - i * DAY_MS));
      dayBuckets.set(key, { date: key, traces: 0, cost: 0, success: 0, failure: 0 });
    }
    for (const t of all) {
      const bucket = dayBuckets.get(dayKey(t.at));
      if (!bucket) continue;
      bucket.traces += 1;
      bucket.cost += t.cost;
      if (t.success) bucket.success += 1;
      if (t.failure) bucket.failure += 1;
    }

    const byTask = new Map<string, typeof all>();
    for (const t of all) {
      const list = byTask.get(t.taskType) ?? [];
      list.push(t);
      byTask.set(t.taskType, list);
    }
    const tasks: TaskRow[] = [...byTask.entries()]
      .map(([taskType, rows]) => ({
        taskType,
        traces: rows.length,
        successRate: rateOf(rows),
        avgCost: rows.length ? sumCost(rows) / rows.length : 0,
        totalCost: sumCost(rows),
      }))
      .sort((a, b) => b.totalCost - a.totalCost)
      .slice(0, 6);

    const models: ModelRow[] = spanAgg
      .filter((row): row is typeof row & { model: string } => Boolean(row.model))
      .map((row) => ({
        model: row.model,
        calls: Number(row.calls ?? 0),
        cost: Number(row.cost ?? 0),
        errorRate: row.calls ? (Number(row.errors ?? 0) / Number(row.calls)) * 100 : 0,
      }))
      .sort((a, b) => b.calls - a.calls)
      .slice(0, 6);

    const lastHour = all.filter((t) => t.at >= new Date(now.getTime() - 3_600_000));
    const last15 = all.filter((t) => t.at >= new Date(now.getTime() - 900_000));
    const dayProjectIds = new Set(
      traceRows
        .filter((row) => row.firstSeenAt >= new Date(now.getTime() - DAY_MS))
        .map((row) => row.taskType),
    );

    const durations = last7.filter((t) => t.durationMs > 0);
    const avgSessionMs = durations.length
      ? durations.reduce((acc, t) => acc + t.durationMs, 0) / durations.length
      : 0;

    const healthyProjects =
      projectRows.length === 0
        ? 0
        : Math.min(projectRows.length, Math.max(1, Math.ceil(dayProjectIds.size / 3)));

    const spend7 = sumCost(last7);
    const spendPrev7 = sumCost(prev7);

    return {
      connected: true,
      kpis: {
        cpst: cpstOf(last7),
        cpstDelta: pctDelta(cpstOf(last7), cpstOf(prev7)),
        spend30d: sumCost(all),
        spendDelta: pctDelta(spend7, spendPrev7),
        successRate: rateOf(last7),
        successDelta: rateOf(last7) - rateOf(prev7),
        avoidableMonthly: avoidable,
        avoidableDelta: pctDelta(avoidable, avoidablePrev),
      },
      counts: {
        traces30d: all.length,
        traces7d: last7.length,
        spans30d: spanAgg.reduce((acc, row) => acc + Number(row.calls ?? 0), 0),
        successful30d: successCount(all),
        failures30d: all.filter((t) => t.failure).length,
        openFindings: open.length,
        projects: projectRows.length,
      },
      activity: {
        onlineNow: new Set(last15.map((t) => t.agent)).size,
        runningSessions: last15.length,
        requestsPerMin: Math.round((lastHour.length / 60) * 10) / 10,
        avgSessionMs,
        healthyProjects,
      },
      series: [...dayBuckets.values()],
      tasks,
      models,
    };
  } catch {
    return EMPTY_OVERVIEW;
  }
}

export type FindingRecord = {
  sampleTraceIds: string[];
  id: string;
  detectorId: string;
  title: string;
  status: string;
  confidence: string;
  occurrences30d: number;
  wastedCost7dUsd: number;
  estMonthlySavingsUsd: number;
  taskTypes: string[];
  lastSeenAt: Date;
  explanationMd: string | null;
  fixRecipe: unknown;
};

export async function getFindings(
  workspaceId: string,
  filters: { status?: string; detector?: string } = {},
): Promise<FindingRecord[]> {
  try {
    const db = getDb();
    const conditions = [eq(findings.workspaceId, workspaceId)];
    if (filters.status && filters.status !== "all") {
      conditions.push(eq(findings.status, filters.status));
    }
    if (filters.detector && filters.detector !== "all") {
      conditions.push(eq(findings.detectorId, filters.detector));
    }

    const rows = await db
      .select({
        id: findings.id,
        detectorId: findings.detectorId,
        title: findings.title,
        status: findings.status,
        confidence: findings.confidence,
        occurrences30d: findings.occurrences30d,
        wastedCost7dUsd: findings.wastedCost7dUsd,
        estMonthlySavingsUsd: findings.estMonthlySavingsUsd,
        taskTypes: findings.affectedTaskTypes,
        lastSeenAt: findings.lastSeenAt,
        explanationMd: findings.explanationMd,
        fixRecipe: findings.fixRecipe,
        sampleTraceIds: findings.sampleTraceIds,
      })
      .from(findings)
      .where(and(...conditions))
      .orderBy(desc(findings.estMonthlySavingsUsd));

    return rows.map((row) => ({
      id: row.id,
      detectorId: row.detectorId,
      title: row.title,
      status: row.status,
      confidence: row.confidence,
      occurrences30d: row.occurrences30d,
      wastedCost7dUsd: Number(row.wastedCost7dUsd ?? 0),
      estMonthlySavingsUsd: Number(row.estMonthlySavingsUsd ?? 0),
      taskTypes: row.taskTypes ?? [],
      lastSeenAt: row.lastSeenAt,
      explanationMd: row.explanationMd,
      fixRecipe: row.fixRecipe,
      sampleTraceIds: row.sampleTraceIds ?? [],
    }));
  } catch {
    return [];
  }
}

export type TraceRecord = {
  id: string;
  traceId: string;
  taskType: string | null;
  agentName: string | null;
  spanCount: number;
  totalCostUsd: number;
  durationMs: number | null;
  models: string[] | null;
  outcome: string | null;
  hasError: boolean;
  firstSeenAt: Date;
};

export async function getTraces(
  workspaceId: string,
  filters: { search?: string; taskType?: string; outcome?: string; limit?: number } = {},
): Promise<TraceRecord[]> {
  try {
    const db = getDb();
    const conditions = [eq(traces.workspaceId, workspaceId)];

    if (filters.search) {
      const like = `%${filters.search}%`;
      const searchCondition = or(ilike(traces.traceId, like), ilike(traces.agentName, like));
      if (searchCondition) conditions.push(searchCondition);
    }
    if (filters.taskType && filters.taskType !== "all") {
      conditions.push(eq(traces.taskType, filters.taskType));
    }
    if (filters.outcome && filters.outcome !== "all") {
      conditions.push(eq(traces.outcome, filters.outcome));
    }

    const rows = await db
      .select({
        id: traces.id,
        traceId: traces.traceId,
        taskType: traces.taskType,
        agentName: traces.agentName,
        spanCount: traces.spanCount,
        totalCostUsd: traces.totalCostUsd,
        durationMs: traces.durationMs,
        models: traces.models,
        outcome: traces.outcome,
        hasError: traces.hasError,
        firstSeenAt: traces.firstSeenAt,
      })
      .from(traces)
      .where(and(...conditions))
      .orderBy(desc(traces.firstSeenAt))
      .limit(filters.limit ?? 40);

    return rows.map((row) => ({
      id: row.id,
      traceId: row.traceId,
      taskType: row.taskType,
      agentName: row.agentName,
      spanCount: row.spanCount,
      totalCostUsd: Number(row.totalCostUsd ?? 0),
      durationMs: row.durationMs,
      models: row.models,
      outcome: row.outcome,
      hasError: row.hasError,
      firstSeenAt: row.firstSeenAt,
    }));
  } catch {
    return [];
  }
}

export async function getTraceDetail(workspaceId: string, traceId: string) {
  try {
    const db = getDb();
    const [trace] = await db
      .select()
      .from(traces)
      .where(and(eq(traces.workspaceId, workspaceId), eq(traces.traceId, traceId)))
      .limit(1);

    if (!trace) return null;

    const spanRows = await db
      .select()
      .from(spans)
      .where(and(eq(spans.workspaceId, workspaceId), eq(spans.traceId, traceId)))
      .orderBy(asc(spans.startTime));

    return { trace, spans: spanRows };
  } catch {
    return null;
  }
}

export async function getFindingDetail(workspaceId: string, findingId: string) {
  try {
    const db = getDb();
    const [finding] = await db
      .select()
      .from(findings)
      .where(and(eq(findings.workspaceId, workspaceId), eq(findings.id, findingId)))
      .limit(1);
    if (!finding) return null;

    const sampleTraceIds = finding.sampleTraceIds ?? [];
    const [hits, traceRows] = await Promise.all([
      db
        .select()
        .from(detectorHits)
        .where(
          and(
            eq(detectorHits.projectId, finding.projectId),
            eq(detectorHits.detectorId, finding.detectorId),
            eq(detectorHits.fingerprint, finding.fingerprint),
          ),
        )
        .orderBy(desc(detectorHits.createdAt))
        .limit(10),
      sampleTraceIds.length
        ? db
            .select({
              traceId: traces.traceId,
              taskType: traces.taskType,
              totalCostUsd: traces.totalCostUsd,
              outcome: traces.outcome,
              firstSeenAt: traces.firstSeenAt,
            })
            .from(traces)
            .where(
              and(
                eq(traces.workspaceId, workspaceId),
                eq(traces.projectId, finding.projectId),
                inArray(traces.traceId, sampleTraceIds),
              ),
            )
        : Promise.resolve([]),
    ]);

    return {
      finding: {
        ...finding,
        wastedCost7dUsd: Number(finding.wastedCost7dUsd ?? 0),
        estMonthlySavingsUsd: Number(finding.estMonthlySavingsUsd ?? 0),
        cpstDeltaUsd: finding.cpstDeltaUsd === null ? null : Number(finding.cpstDeltaUsd),
        verifiedSavingsUsd:
          finding.verifiedSavingsUsd === null ? null : Number(finding.verifiedSavingsUsd),
      },
      hits: hits.map((hit) => ({
        id: hit.id,
        traceId: hit.traceId,
        severity: hit.severity,
        wastedCostUsd: Number(hit.wastedCostUsd ?? 0),
        wastedTokens: Number(hit.wastedTokens ?? 0),
        evidenceSpanIds: hit.evidenceSpanIds ?? [],
        details: hit.details,
        createdAt: hit.createdAt,
      })),
      traces: traceRows.map((row) => ({
        ...row,
        totalCostUsd: Number(row.totalCostUsd ?? 0),
      })),
    };
  } catch {
    return null;
  }
}

export async function getTaskTypes(workspaceId: string): Promise<string[]> {
  try {
    const db = getDb();
    const rows = await db
      .selectDistinct({ taskType: traces.taskType })
      .from(traces)
      .where(eq(traces.workspaceId, workspaceId));
    return rows
      .map((row) => row.taskType)
      .filter((value): value is string => Boolean(value))
      .sort();
  } catch {
    return [];
  }
}

export type ProjectRecord = {
  id: string;
  name: string;
  slug: string;
  payloadMode: string;
  createdAt: Date;
};

export async function getProjects(workspaceId: string): Promise<ProjectRecord[]> {
  try {
    const db = getDb();
    const rows = await db
      .select({
        id: projects.id,
        name: projects.name,
        slug: projects.slug,
        payloadMode: projects.payloadMode,
        createdAt: projects.createdAt,
      })
      .from(projects)
      .where(eq(projects.workspaceId, workspaceId))
      .orderBy(asc(projects.createdAt));
    return rows;
  } catch {
    return [];
  }
}

export type ApiKeyRecord = {
  id: string;
  projectId: string | null;
  name: string;
  prefix: string;
  scopes: string[] | null;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
};

export async function getApiKeys(workspaceId: string): Promise<ApiKeyRecord[]> {
  try {
    const db = getDb();
    const rows = await db
      .select({
        id: apiKeys.id,
        projectId: apiKeys.projectId,
        name: apiKeys.name,
        prefix: apiKeys.prefix,
        scopes: apiKeys.scopes,
        lastUsedAt: apiKeys.lastUsedAt,
        revokedAt: apiKeys.revokedAt,
        createdAt: apiKeys.createdAt,
      })
      .from(apiKeys)
      .where(eq(apiKeys.workspaceId, workspaceId))
      .orderBy(desc(apiKeys.createdAt));
    return rows;
  } catch {
    return [];
  }
}

export type UsageSummary = {
  spanCount: number;
  month: string;
  quota: number;
};

export async function getUsageSummary(workspaceId: string, quota: number): Promise<UsageSummary> {
  try {
    const db = getDb();
    const [row] = await db
      .select({ spanCount: sql<number>`count(*)::int` })
      .from(spans)
      .where(eq(spans.workspaceId, workspaceId));
    return {
      spanCount: Number(row?.spanCount ?? 0),
      month: new Date().toISOString().slice(0, 7),
      quota,
    };
  } catch {
    return { spanCount: 0, month: new Date().toISOString().slice(0, 7), quota };
  }
}

export type BillingInvoiceRow = {
  id: string;
  amountUsd: number;
  status: string;
  paidAt: Date | null;
  createdAt: Date;
  pdfUrl: string | null;
};

export type BillingState = {
  subscription: {
    planId: string;
    status: string;
    currentPeriodEnd: Date | null;
    cancelAtPeriodEnd: boolean;
  } | null;
  invoices: BillingInvoiceRow[];
  usage: UsageSummary;
};

/**
 * Billing data for the dashboard. Usage prefers the metered counter used for
 * plan enforcement and falls back to spans observed this month for workspaces
 * whose history predates metering.
 */
export async function getBillingState(workspaceId: string, quota: number): Promise<BillingState> {
  const month = new Date().toISOString().slice(0, 7);
  const monthStart = new Date(`${month}-01T00:00:00.000Z`);
  try {
    const db = getDb();
    const [subscriptionRows, invoiceRows, meteredRows, observedRows] = await Promise.all([
      db
        .select({
          planId: billingSubscriptions.planId,
          status: billingSubscriptions.status,
          currentPeriodEnd: billingSubscriptions.currentPeriodEnd,
          cancelAtPeriodEnd: billingSubscriptions.cancelAtPeriodEnd,
        })
        .from(billingSubscriptions)
        .where(eq(billingSubscriptions.workspaceId, workspaceId))
        .orderBy(desc(billingSubscriptions.createdAt))
        .limit(1),
      db
        .select({
          id: billingInvoices.id,
          amountUsd: billingInvoices.amountUsd,
          status: billingInvoices.status,
          paidAt: billingInvoices.paidAt,
          createdAt: billingInvoices.createdAt,
          pdfUrl: billingInvoices.pdfUrl,
        })
        .from(billingInvoices)
        .where(eq(billingInvoices.workspaceId, workspaceId))
        .orderBy(desc(billingInvoices.createdAt))
        .limit(12),
      db
        .select({ spans: sql<number>`coalesce(sum(${billingUsage.spansIngested}), 0)::int` })
        .from(billingUsage)
        .where(and(eq(billingUsage.workspaceId, workspaceId), eq(billingUsage.month, month))),
      db
        .select({ spans: sql<number>`count(*)::int` })
        .from(spans)
        .where(and(eq(spans.workspaceId, workspaceId), gte(spans.startTime, monthStart))),
    ]);

    const subscription = subscriptionRows[0];
    const spanCount = Math.max(
      Number(meteredRows[0]?.spans ?? 0),
      Number(observedRows[0]?.spans ?? 0),
    );
    return {
      subscription: subscription
        ? {
            planId: subscription.planId,
            status: subscription.status,
            currentPeriodEnd: subscription.currentPeriodEnd,
            cancelAtPeriodEnd: subscription.cancelAtPeriodEnd === "true",
          }
        : null,
      invoices: invoiceRows.map((row) => ({
        id: row.id,
        amountUsd: Number(row.amountUsd ?? 0),
        status: row.status,
        paidAt: row.paidAt,
        createdAt: row.createdAt,
        pdfUrl: row.pdfUrl,
      })),
      usage: { spanCount, month, quota },
    };
  } catch {
    return {
      subscription: null,
      invoices: [],
      usage: { spanCount: 0, month, quota },
    };
  }
}

export type ReplayRecord = {
  id: string;
  projectId: string;
  findingId: string | null;
  status: string;
  verdict: string | null;
  sampleSize: number;
  judgeModel: string;
  budgetUsd: number;
  originalCostUsd: number | null;
  candidateCostUsd: number | null;
  judgeCostUsd: number | null;
  win: number;
  tie: number;
  loss: number;
  deterministicFail: number;
  latencyDeltaMsP50: number | null;
  fixRecipe: unknown;
  createdAt: Date;
  completedAt: Date | null;
};

export async function getReplayExperiments(workspaceId: string): Promise<ReplayRecord[]> {
  try {
    const db = getDb();
    const rows = await db
      .select()
      .from(replayExperiments)
      .where(eq(replayExperiments.workspaceId, workspaceId))
      .orderBy(desc(replayExperiments.createdAt))
      .limit(50);

    return rows.map((row) => ({
      id: row.id,
      projectId: row.projectId,
      findingId: row.findingId,
      status: row.status,
      verdict: row.verdict,
      sampleSize: row.sampleSize,
      judgeModel: row.judgeModel,
      budgetUsd: Number(row.budgetUsd ?? 0),
      originalCostUsd: row.originalCostUsd === null ? null : Number(row.originalCostUsd),
      candidateCostUsd: row.candidateCostUsd === null ? null : Number(row.candidateCostUsd),
      judgeCostUsd: row.judgeCostUsd === null ? null : Number(row.judgeCostUsd),
      win: row.win ?? 0,
      tie: row.tie ?? 0,
      loss: row.loss ?? 0,
      deterministicFail: row.deterministicFail ?? 0,
      latencyDeltaMsP50: row.latencyDeltaMsP50,
      fixRecipe: row.fixRecipe,
      createdAt: row.createdAt,
      completedAt: row.completedAt,
    }));
  } catch {
    return [];
  }
}

export async function getReplayExperiment(workspaceId: string, id: string) {
  try {
    const db = getDb();
    const [experiment] = await db
      .select()
      .from(replayExperiments)
      .where(and(eq(replayExperiments.workspaceId, workspaceId), eq(replayExperiments.id, id)))
      .limit(1);

    if (!experiment) return null;

    const pairs = await db
      .select()
      .from(replayPairs)
      .where(eq(replayPairs.experimentId, experiment.id))
      .limit(50);

    return { experiment, pairs };
  } catch {
    return null;
  }
}
