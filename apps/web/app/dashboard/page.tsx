import { type ActivityDay, ActivityLog } from "@/components/charts/activity-log";
import { UsagePanel } from "@/components/charts/usage-panel";
import { ShareButton } from "@/components/share-button";
import { Badge, Card, EmptyState, InfoDot, Sparkline, TrendPill } from "@/components/ui";
import { getFindings, getOverview, getTraces, getWorkspaceContext } from "@/lib/data";
import {
  detectorLabel,
  formatNumber,
  formatPercent,
  formatRelative,
  formatUsd,
  planLabel,
  titleCase,
} from "@/lib/format";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Gauge,
  Radio,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return "Working late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function severityTone(savings: number): "danger" | "amber" | "neutral" {
  if (savings >= 30) return "danger";
  if (savings >= 15) return "amber";
  return "neutral";
}

export default async function DashboardPage() {
  const workspace = await getWorkspaceContext();

  if (!workspace) {
    return (
      <div className="space-y-5">
        <header>
          <p className="section-label">Overview</p>
          <h1 className="display-lg mt-2">Welcome to LeanLoop.</h1>
          <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed text-muted-foreground">
            Create a workspace, connect an agent, and LeanLoop will show you what every successful
            task actually costs.
          </p>
        </header>
        <Card className="p-8">
          <EmptyState
            icon={<Gauge className="h-7 w-7" />}
            title="No workspace found"
            description="Run the database migrations and the demo seed to explore the product with realistic telemetry, or create your own workspace."
            action={
              <div className="flex gap-2">
                <Link href="/dashboard/settings" className="btn-primary">
                  Open settings <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/docs/quickstart" className="btn">
                  Read quickstart
                </Link>
              </div>
            }
          />
        </Card>
      </div>
    );
  }

  const [overview, openFindings, recentTraces] = await Promise.all([
    getOverview(workspace.workspaceId),
    getFindings(workspace.workspaceId, { status: "open" }),
    getTraces(workspace.workspaceId, { limit: 5 }),
  ]);

  const { kpis, counts, activity, series, models } = overview;
  const avoidableTop = [...openFindings]
    .sort((a, b) => b.estMonthlySavingsUsd - a.estMonthlySavingsUsd)
    .slice(0, 4);

  const cpstSpark = series.map((point) => (point.success === 0 ? 0 : point.cost / point.success));
  const costSpark = series.map((point) => point.cost);
  const successSpark = series.map((point) =>
    point.traces === 0 ? 0 : (point.success / point.traces) * 100,
  );

  const week = series.slice(-7);
  const prevWeek = series.slice(-14, -7);

  const activityDays: ActivityDay[] = week.map((point) => {
    const date = new Date(`${point.date}T00:00:00Z`);
    return {
      key: point.date,
      weekday: WEEKDAYS[date.getUTCDay()] ?? "",
      dayLabel: `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`,
      rows: { runs: point.traces, failures: point.failure, spend: point.cost },
    };
  });

  const rate = (points: typeof series, key: "failure") => {
    const total = points.reduce((acc, point) => acc + point.traces, 0);
    const value = points.reduce((acc, point) => acc + point[key], 0);
    return total === 0 ? 0 : (value / total) * 100;
  };
  const failureNow = rate(week, "failure");
  const failureBefore = rate(prevWeek, "failure");
  const failureDelta = failureNow - failureBefore;

  const avoidableShare = kpis.spend30d > 0 ? (kpis.avoidableMonthly / kpis.spend30d) * 100 : 0;

  const metrics = [
    {
      name: "Cost per task",
      value: formatUsd(kpis.cpst, { decimals: 4 }),
      delta: kpis.cpstDelta,
      invert: true,
      spark: cpstSpark,
      tone: "brand" as const,
    },
    {
      name: "Failure rate",
      value: formatPercent(failureNow, 1),
      delta: failureDelta,
      invert: true,
      spark: series.map((point) => point.failure),
      tone: "danger" as const,
    },
    {
      name: "Avoidable share",
      value: formatPercent(avoidableShare, 1),
      delta: kpis.avoidableDelta,
      invert: true,
      spark: costSpark,
      tone: "amber" as const,
    },
  ];
  const healthyMetrics = metrics.filter((metric) =>
    metric.invert ? metric.delta <= 0 : metric.delta >= 0,
  ).length;

  const modelMix = [...models].sort((a, b) => b.cost - a.cost).slice(0, 4);
  const modelTotal = modelMix.reduce((acc, model) => acc + model.cost, 0) || 1;
  const MODEL_COLORS = ["#7CD44D", "#F59E0B", "#3B82F6", "#EF5350"];

  const openCount = counts.openFindings;
  const healthy = activity.healthyProjects;
  const totalProjects = Math.max(counts.projects, 1);
  const hasData = counts.traces30d > 0;

  return (
    <div className="space-y-3">
      {!hasData ? (
        <Card className="p-8">
          <EmptyState
            icon={<Radio className="h-7 w-7" />}
            title="Waiting for your first trace"
            description="LeanLoop is connected, but no spans have arrived in the last 30 days. Send a trace with the SDK or the OpenTelemetry endpoint and this dashboard will populate immediately."
            action={
              <div className="flex gap-2">
                <Link href="/docs/quickstart" className="btn-primary">
                  Send a test trace <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/docs/sdk" className="btn">
                  SDK reference
                </Link>
              </div>
            }
          />
        </Card>
      ) : (
        <>
          {/* Workspace card */}
          <section className="rounded-xl border border-line bg-[#0D0D0D] px-4 py-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#2A2A2A] bg-[#171717]">
                  <span className="text-[15px] font-medium text-foreground">
                    {workspace.workspaceName.slice(0, 1).toUpperCase()}
                  </span>
                </div>
                <div className="min-w-0">
                  <h1 className="text-[17px] font-medium leading-tight tracking-[-0.02em] text-foreground">
                    {greeting()}, {workspace.workspaceName}
                  </h1>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted-foreground">
                    <span>{planLabel(workspace.plan)} plan</span>
                    <span className="text-[#3A3A3A]">•</span>
                    <span className="inline-flex items-center gap-1.5 rounded border border-line bg-[#151515] px-1.5 py-0.5 text-[10.5px]">
                      Team: {workspace.workspaceName} Platform
                    </span>
                    <span className="text-[#3A3A3A]">•</span>
                    <span className="text-subtle">
                      Last activity{" "}
                      {recentTraces[0] ? formatRelative(recentTraces[0].firstSeenAt) : "—"}
                    </span>
                  </p>
                  <p className="mt-1.5 max-w-xl text-[11.5px] leading-relaxed text-subtle">
                    {formatNumber(counts.traces30d)} runs and {formatNumber(counts.spans30d)} spans
                    analyzed across {counts.projects} project{counts.projects === 1 ? "" : "s"}.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <ShareButton />
                <Link href="/dashboard/billing" className="btn">
                  View billing
                </Link>
              </div>
            </div>
          </section>

          <ActivityLog days={activityDays} />

          {/* Charts */}
          <div className="grid gap-3 lg:grid-cols-2">
            <UsagePanel series={series} kind="runs" />
            <UsagePanel series={series} kind="outcome" />
          </div>

          {/* Metrics */}
          <div className="grid gap-3 lg:grid-cols-2">
            <section className="rounded-xl border border-line bg-[#0D0D0D] p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <h2 className="card-title">Cost metrics</h2>
                  <InfoDot text="Cost efficiency signals for the last 30 days." />
                </div>
                <span className="rounded-md border border-line bg-[#151515] px-2 py-1 text-[10.5px] text-muted-foreground">
                  Last 30d
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between text-[11.5px]">
                <span className="text-muted-foreground">Metrics performing well</span>
                <span className="tabular-nums text-muted-foreground">
                  {healthyMetrics}/{metrics.length}
                </span>
              </div>
              <div className="mt-2 h-[5px] w-full overflow-hidden rounded-full bg-[#1C1C1C]">
                <div
                  className="h-full rounded-full bg-[#7CD44D]"
                  style={{ width: `${(healthyMetrics / metrics.length) * 100}%` }}
                />
              </div>

              <p className="mt-4 text-[11.5px] text-muted-foreground">Metrics to pay attention</p>
              <div className="mt-2 space-y-1">
                {metrics.map((metric) => {
                  const good = metric.invert ? metric.delta <= 0 : metric.delta >= 0;
                  return (
                    <div
                      key={metric.name}
                      className="flex items-center gap-3 rounded-lg px-1 py-2 transition-colors hover:bg-[#131313]"
                    >
                      <span className="w-[92px] shrink-0 truncate text-[11.5px] text-muted-foreground">
                        {metric.name}
                      </span>
                      <span className="w-[74px] shrink-0 text-[12px] tabular-nums text-foreground">
                        {metric.value}
                      </span>
                      <span
                        className={`w-[54px] shrink-0 text-[11px] font-medium tabular-nums ${
                          good ? "text-emerald" : "text-danger"
                        }`}
                        title="Change against the previous 7 days"
                      >
                        {Math.abs(metric.delta) >= 200
                          ? metric.delta > 0
                            ? "+200%+"
                            : "−200%+"
                          : `${metric.delta > 0 ? "+" : ""}${metric.delta.toFixed(1)}%`}
                      </span>
                      <div className="hidden w-[64px] shrink-0 sm:block">
                        <div className="relative h-[3px] rounded-full bg-[#242424]">
                          <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#D4D4D4]" />
                        </div>
                      </div>
                      <Sparkline values={metric.spark} width={78} height={22} className="ml-auto" />
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-xl border border-line bg-[#0D0D0D] p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <h2 className="card-title">Model mix</h2>
                  <InfoDot text="Share of spend per model. Only the four largest models are shown." />
                </div>
                <span className="rounded-md border border-line bg-[#151515] px-2 py-1 text-[10.5px] text-muted-foreground">
                  Last 30d
                </span>
              </div>

              <div className="mt-4 flex h-[6px] w-full gap-[3px] overflow-hidden">
                {modelMix.map((model, index) => (
                  <span
                    key={model.model}
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(4, (model.cost / modelTotal) * 100)}%`,
                      background: MODEL_COLORS[index % MODEL_COLORS.length],
                    }}
                  />
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between text-[11.5px]">
                <span className="text-muted-foreground">Total spend</span>
                <span className="tabular-nums text-foreground">
                  {formatUsd(kpis.spend30d, { decimals: 2 })}
                </span>
              </div>

              <div className="mt-3 space-y-2 border-t border-line/70 pt-3">
                {modelMix.length === 0 ? (
                  <p className="py-4 text-center text-[11.5px] text-subtle">No model usage yet.</p>
                ) : (
                  modelMix.map((model, index) => (
                    <div key={model.model} className="flex items-center gap-2">
                      <span
                        className="h-[7px] w-[7px] shrink-0 rounded-full"
                        style={{ background: MODEL_COLORS[index % MODEL_COLORS.length] }}
                      />
                      <span className="truncate text-[11.5px] text-muted-foreground">
                        {model.model}
                      </span>
                      <span className="ml-auto shrink-0 text-[11.5px] tabular-nums text-foreground">
                        {formatUsd(model.cost, { decimals: 2 })}
                      </span>
                      <span className="w-[38px] shrink-0 text-right text-[10.5px] tabular-nums text-[#5C5C5C]">
                        {((model.cost / modelTotal) * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#7CD44D]" />
                  Healthy projects
                </span>
                <span className="tabular-nums text-foreground">
                  {healthy}/{totalProjects}
                </span>
              </div>
            </section>
          </div>

          {/* KPI strip */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Cost per successful task"
              value={formatUsd(kpis.cpst, { decimals: 4 })}
              delta={<TrendPill value={kpis.cpstDelta} invert suffix="%" />}
              hint="vs previous 7 days"
              spark={cpstSpark}
              accent="#7C5CFC"
            />
            <KpiCard
              label="30-day spend"
              value={formatUsd(kpis.spend30d, { compact: true, decimals: 2 })}
              delta={<TrendPill value={kpis.spendDelta} suffix="%" />}
              hint="vs previous 7 days"
              spark={costSpark}
              accent="#3B82F6"
            />
            <KpiCard
              label="Task success rate"
              value={formatPercent(kpis.successRate, 1)}
              delta={<TrendPill value={kpis.successDelta} suffix=" pts" />}
              hint={`${formatNumber(counts.successful30d)} of ${formatNumber(counts.traces30d)} runs`}
              spark={successSpark}
              accent="#7CD44D"
            />
            <KpiCard
              label="Avoidable spend / mo"
              value={formatUsd(kpis.avoidableMonthly, { decimals: 2 })}
              delta={<Badge tone="amber">{openCount} active</Badge>}
              hint="loops, caching and context waste"
              spark={series.map((point) => point.failure)}
              accent="#F59E0B"
            />
          </div>

          {/* Findings + traces */}
          <div className="grid gap-3 xl:grid-cols-12">
            <Card className="overflow-hidden xl:col-span-7">
              <div className="flex items-center justify-between px-4 pt-4">
                <div>
                  <h2 className="card-title">Priority findings</h2>
                  <p className="card-subtitle">Ranked by estimated monthly savings</p>
                </div>
                <Link
                  href="/dashboard/findings"
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  View all <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-y border-line text-[9.5px] uppercase tracking-[0.1em] text-[#5C5C5C]">
                      <th className="px-4 py-2 font-medium">Finding</th>
                      <th className="px-3 py-2 font-medium">Hits</th>
                      <th className="px-3 py-2 text-right font-medium">Savings</th>
                      <th className="px-4 py-2 text-right font-medium">Last seen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {avoidableTop.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-10 text-center text-[12px] text-subtle">
                          No open findings. Every workflow is inside its budget.
                        </td>
                      </tr>
                    ) : (
                      avoidableTop.map((finding) => (
                        <tr
                          key={finding.id}
                          className="border-b border-line/70 text-[12px] transition-colors last:border-b-0 hover:bg-[#121212]"
                        >
                          <td className="max-w-[300px] px-4 py-2.5">
                            <div className="flex items-center gap-2">
                              <Badge tone={severityTone(finding.estMonthlySavingsUsd)}>
                                {detectorLabel(finding.detectorId)}
                              </Badge>
                            </div>
                            <Link
                              href={`/dashboard/findings/${finding.id}`}
                              className="mt-1.5 block truncate text-foreground hover:text-brand-200"
                            >
                              {finding.title}
                            </Link>
                          </td>
                          <td className="px-3 py-2.5 tabular-nums text-muted-foreground">
                            {formatNumber(finding.occurrences30d)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-medium tabular-nums text-emerald">
                            {formatUsd(finding.estMonthlySavingsUsd, { decimals: 2 })}/mo
                          </td>
                          <td className="px-4 py-2.5 text-right text-subtle">
                            {formatRelative(finding.lastSeenAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[10.5px] text-[#5C5C5C]">
                <span>
                  {formatNumber(counts.traces30d)} runs · {formatNumber(counts.spans30d)} spans
                </span>
                <span>
                  {formatPercent(
                    counts.traces30d === 0 ? 0 : (counts.failures30d / counts.traces30d) * 100,
                    1,
                  )}{" "}
                  failure rate
                </span>
              </div>
            </Card>

            <Card className="overflow-hidden xl:col-span-5">
              <div className="flex items-center justify-between px-4 pt-4">
                <div>
                  <h2 className="card-title">Recent activity</h2>
                  <p className="card-subtitle">Latest agent runs</p>
                </div>
                <Link
                  href="/dashboard/traces"
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  All traces <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="mt-2 divide-y divide-line/70">
                {recentTraces.length === 0 ? (
                  <p className="px-4 py-10 text-center text-[12px] text-subtle">No traces yet.</p>
                ) : (
                  recentTraces.map((trace) => (
                    <Link
                      key={trace.id}
                      href={`/dashboard/traces/${encodeURIComponent(trace.traceId)}`}
                      className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-[#121212]"
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                          trace.outcome === "failure"
                            ? "border-danger/30 bg-danger-soft text-danger"
                            : "border-line bg-[#151515] text-muted-foreground"
                        }`}
                      >
                        {trace.outcome === "failure" ? (
                          <TriangleAlert className="h-3.5 w-3.5" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] text-foreground">
                          {titleCase(trace.taskType ?? "unclassified")}
                        </p>
                        <p className="truncate font-mono text-[10px] text-[#5C5C5C]">
                          {trace.traceId}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11.5px] tabular-nums text-foreground">
                          {formatUsd(trace.totalCostUsd, { decimals: 3 })}
                        </p>
                        <p className="flex items-center gap-1 text-[10px] text-[#5C5C5C]">
                          <Clock3 className="h-2.5 w-2.5" />
                          {formatRelative(trace.firstSeenAt)}
                        </p>
                      </div>
                    </Link>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[10.5px] text-[#5C5C5C]">
                <span>{formatNumber(counts.traces7d)} runs in the last 7 days</span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald" /> Ingesting
                </span>
              </div>
            </Card>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-1 text-[10.5px] text-[#5C5C5C]">
            <p>
              Aggregated from {formatNumber(counts.spans30d)} spans across {counts.projects} project
              {counts.projects === 1 ? "" : "s"}. Costs reflect provider-reported usage where
              available.
            </p>
            <div className="flex items-center gap-3">
              <Link href="/dashboard/settings" className="hover:text-muted-foreground">
                API keys
              </Link>
              <Link href="/docs/detectors" className="hover:text-muted-foreground">
                Detector catalogue
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  delta,
  hint,
  spark,
  accent,
}: {
  label: string;
  value: string;
  delta: React.ReactNode;
  hint: string;
  spark: number[];
  accent: string;
}) {
  return (
    <Card className="group p-4 transition-colors hover:border-[#2E2E2E]">
      <div className="flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
        <p className="text-[11px] text-muted-foreground">{label}</p>
      </div>
      <div className="mt-2.5 flex items-end justify-between gap-2">
        <p className="nan-kpi">{value}</p>
        {delta}
      </div>
      <div className="mt-3 flex items-end justify-between gap-2 border-t border-line/70 pt-2.5">
        <span className="text-[10.5px] text-[#5C5C5C]">{hint}</span>
        <Sparkline values={spark} width={82} height={22} color={accent} />
      </div>
    </Card>
  );
}
