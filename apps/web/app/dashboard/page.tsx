import { ModelChart } from "@/components/charts/model-chart";
import { TrafficChart } from "@/components/charts/traffic-chart";
import { ShareButton } from "@/components/share-button";
import { Badge, Card, EmptyState, Sparkline, StatusDot, TrendPill } from "@/components/ui";
import { getFindings, getOverview, getTraces, getWorkspaceContext } from "@/lib/data";
import {
  detectorLabel,
  formatDuration,
  formatNumber,
  formatPercent,
  formatRelative,
  formatUsd,
  titleCase,
} from "@/lib/format";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  CircleDollarSign,
  Clock3,
  Gauge,
  Radio,
  ShieldCheck,
  Sparkles,
  Timer,
  TriangleAlert,
  Zap,
} from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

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
      <div className="space-y-8">
        <header>
          <p className="section-label">Overview</p>
          <h1 className="display-lg mt-2">Welcome to LeanLoop.</h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted-foreground">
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
    .slice(0, 3);

  const cpstSpark = series.map((point) => (point.success === 0 ? 0 : point.cost / point.success));
  const costSpark = series.map((point) => point.cost);
  const successSpark = series.map((point) =>
    point.traces === 0 ? 0 : (point.success / point.traces) * 100,
  );
  const failureSpark = series.map((point) => point.failure);
  const workflowBars = series
    .slice(-18)
    .map((point) => ({ date: point.date, value: point.traces }));
  const maxBar = Math.max(1, ...workflowBars.map((bar) => bar.value));
  const avoidableBars =
    avoidableTop.length > 0
      ? avoidableTop.map((finding) => ({ id: finding.id, value: finding.estMonthlySavingsUsd }))
      : [4, 7, 5].map((value, index) => ({ id: `fallback-${index}`, value }));

  const hasData = counts.traces30d > 0;
  const healthy = activity.healthyProjects;
  const totalProjects = Math.max(counts.projects, 1);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">Overview</p>
          <h1 className="display-lg mt-1.5">
            {greeting()}, <span className="text-brand-200">{workspace.workspaceName}</span>.
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Here&apos;s what&apos;s happening across your AI workflows and usage.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ShareButton />
          <Link href="/dashboard/report" className="btn-primary">
            <ArrowUpRight className="h-3.5 w-3.5" />
            Export
          </Link>
        </div>
      </header>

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
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Action queue */}
            <Card className="relative overflow-hidden bg-gradient-to-br from-[#191734] via-[#141420] to-panel p-5">
              <div className="pointer-events-none absolute inset-0 bg-hero-glow opacity-70" />
              <div className="relative flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md border border-brand/40 bg-brand/20">
                    <Sparkles className="h-3.5 w-3.5 text-brand-200" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-foreground">Waste review</p>
                    <p className="text-[10.5px] uppercase tracking-[0.14em] text-brand-200/70">
                      Action queue
                    </p>
                  </div>
                </div>
                <Badge tone="brand">Live</Badge>
              </div>

              <p className="relative mt-5 font-display text-[2.15rem] leading-none text-foreground">
                {openFindings.length === 0
                  ? "All clear."
                  : `${openFindings.length} issue${openFindings.length === 1 ? "" : "s"} to review`}
              </p>
              <p className="relative mt-2 max-w-[240px] text-[12px] leading-relaxed text-muted-foreground">
                {openFindings.length === 0
                  ? "No open waste findings in the last 30 days. New detections land here automatically."
                  : `${formatUsd(kpis.avoidableMonthly, { decimals: 2 })} in estimated monthly spend is recoverable from the open findings.`}
              </p>

              <div className="relative mt-5 flex items-end justify-between gap-3">
                <Link
                  href="/dashboard/findings"
                  className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-brand-400"
                >
                  Review findings
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <div className="flex h-12 items-end gap-1">
                  {avoidableBars.map((bar, index) => (
                    <span
                      key={bar.id}
                      className="w-2.5 rounded-sm bg-gradient-to-t from-brand-600 to-brand-300"
                      style={{
                        height: `${Math.max(18, (bar.value / (avoidableTop[0]?.estMonthlySavingsUsd || 1)) * 100)}%`,
                        opacity: 0.55 + index * 0.15,
                      }}
                    />
                  ))}
                </div>
              </div>
            </Card>

            {/* Active workspace */}
            <Card className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[13px] font-semibold text-foreground">Active workspace</p>
                  <p className="mt-1 text-[11px] text-subtle">
                    Real-time activity across your agents
                  </p>
                </div>
                <StatusDot />
              </div>

              <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5">
                <div>
                  <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.1em] text-subtle">
                    <Bot className="h-3 w-3" /> Active agents
                  </div>
                  <p className="mt-1.5 text-[24px] font-semibold leading-none tabular-nums text-foreground">
                    {formatNumber(activity.onlineNow)}
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.1em] text-subtle">
                    <Radio className="h-3 w-3" /> Running sessions
                  </div>
                  <p className="mt-1.5 text-[24px] font-semibold leading-none tabular-nums text-foreground">
                    {formatNumber(activity.runningSessions)}
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.1em] text-subtle">
                    <Zap className="h-3 w-3" /> Runs / min
                  </div>
                  <p className="mt-1.5 text-[24px] font-semibold leading-none tabular-nums text-foreground">
                    {activity.requestsPerMin.toFixed(1)}
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.1em] text-subtle">
                    <Timer className="h-3 w-3" /> Avg run time
                  </div>
                  <p className="mt-1.5 text-[24px] font-semibold leading-none tabular-nums text-foreground">
                    {formatDuration(activity.avgSessionMs)}
                  </p>
                </div>
              </div>
            </Card>

            {/* Workflow status */}
            <Card className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[13px] font-semibold text-foreground">Workflow status</p>
                  <p className="mt-1 text-[11px] text-subtle">Health of critical agent workflows</p>
                </div>
                <StatusDot tone={healthy >= totalProjects ? "emerald" : "amber"} />
              </div>

              <div className="mt-5 flex h-[62px] items-end gap-1.5">
                {workflowBars.map((bar, index) => (
                  <span
                    key={bar.date}
                    className="flex-1 rounded-[3px]"
                    style={{
                      height: `${Math.max(12, (bar.value / maxBar) * 100)}%`,
                      background:
                        index === workflowBars.length - 1
                          ? "#C7BFFA"
                          : "linear-gradient(180deg, #6F63D6 0%, #4A4095 100%)",
                      opacity: index === workflowBars.length - 1 ? 1 : 0.75,
                    }}
                    title={`${bar.value} runs`}
                  />
                ))}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-line/70 pt-3.5">
                <div>
                  <p className="text-[10.5px] text-subtle">Healthy workflows</p>
                  <p className="mt-1 text-[14px] font-medium tabular-nums text-foreground">
                    {healthy}/{totalProjects}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] text-subtle">Success rate</p>
                  <p className="mt-1 text-[14px] font-medium tabular-nums text-foreground">
                    {formatPercent(kpis.successRate, 1)}
                  </p>
                </div>
              </div>
            </Card>
          </div>

          {/* KPI strip */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Cost per successful task"
              value={formatUsd(kpis.cpst, { decimals: 4 })}
              delta={<TrendPill value={kpis.cpstDelta} invert />}
              hint="vs previous 7 days"
              spark={cpstSpark}
              tone="brand"
              icon={<CircleDollarSign className="h-3.5 w-3.5" />}
            />
            <KpiCard
              label="30-day spend"
              value={formatUsd(kpis.spend30d, { compact: true, decimals: 2 })}
              delta={<TrendPill value={kpis.spendDelta} />}
              hint="vs previous 7 days"
              spark={costSpark}
              tone="cyan"
              icon={<Gauge className="h-3.5 w-3.5" />}
            />
            <KpiCard
              label="Task success rate"
              value={formatPercent(kpis.successRate, 1)}
              delta={<TrendPill value={kpis.successDelta} suffix=" pts" />}
              hint={`${formatNumber(counts.successful30d)} of ${formatNumber(counts.traces30d)} runs`}
              spark={successSpark}
              tone="emerald"
              icon={<ShieldCheck className="h-3.5 w-3.5" />}
            />
            <KpiCard
              label="Avoidable spend / mo"
              value={formatUsd(kpis.avoidableMonthly, { decimals: 2 })}
              delta={<Badge tone="amber">{counts.openFindings} active</Badge>}
              hint="loops, caching and context waste"
              spark={failureSpark}
              tone="amber"
              icon={<TriangleAlert className="h-3.5 w-3.5" />}
            />
          </div>

          {/* Charts */}
          <div className="grid gap-4 xl:grid-cols-12">
            <Card className="overflow-hidden xl:col-span-7">
              <TrafficChart series={series} />
            </Card>
            <Card className="overflow-hidden xl:col-span-5">
              <ModelChart models={models} />
            </Card>
          </div>

          {/* Findings + traces */}
          <div className="grid gap-4 xl:grid-cols-12">
            <Card className="overflow-hidden xl:col-span-7">
              <div className="flex items-center justify-between px-5 pt-5">
                <div>
                  <h3 className="text-[15px] font-semibold text-foreground">Priority findings</h3>
                  <p className="mt-1 text-[12px] text-subtle">
                    Ranked by estimated monthly savings
                  </p>
                </div>
                <Link
                  href="/dashboard/findings"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-brand-200 hover:text-brand-100"
                >
                  View all <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-y border-line/70 bg-surface/60 text-[10.5px] uppercase tracking-[0.08em] text-subtle">
                      <th className="px-5 py-2 font-medium">Finding</th>
                      <th className="px-3 py-2 font-medium">Occurrences</th>
                      <th className="px-3 py-2 text-right font-medium">Savings</th>
                      <th className="px-5 py-2 text-right font-medium">Last seen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {avoidableTop.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-5 py-10 text-center text-[12.5px] text-subtle"
                        >
                          No open findings. Every workflow is inside its budget.
                        </td>
                      </tr>
                    ) : (
                      avoidableTop.map((finding) => (
                        <tr
                          key={finding.id}
                          className="border-b border-line/50 text-[12.5px] transition-colors hover:bg-elevated/40"
                        >
                          <td className="max-w-[280px] px-5 py-3">
                            <div className="flex items-center gap-2">
                              <Badge tone={severityTone(finding.estMonthlySavingsUsd)}>
                                {detectorLabel(finding.detectorId)}
                              </Badge>
                            </div>
                            <p className="mt-1.5 truncate text-foreground">{finding.title}</p>
                          </td>
                          <td className="px-3 py-3 tabular-nums text-muted-foreground">
                            {formatNumber(finding.occurrences30d)}
                          </td>
                          <td className="px-3 py-3 text-right font-medium tabular-nums text-emerald">
                            {formatUsd(finding.estMonthlySavingsUsd, { decimals: 2 })}/mo
                          </td>
                          <td className="px-5 py-3 text-right text-subtle">
                            {formatRelative(finding.lastSeenAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-line/70 px-5 py-3 text-[11.5px] text-subtle">
                <span>
                  {formatNumber(counts.traces30d)} runs · {formatNumber(counts.spans30d)} spans
                  analyzed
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
              <div className="flex items-center justify-between px-5 pt-5">
                <div>
                  <h3 className="text-[15px] font-semibold text-foreground">Recent activity</h3>
                  <p className="mt-1 text-[12px] text-subtle">Latest agent runs</p>
                </div>
                <Link
                  href="/dashboard/traces"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-brand-200 hover:text-brand-100"
                >
                  All traces <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-3 divide-y divide-line/50">
                {recentTraces.length === 0 ? (
                  <p className="px-5 py-10 text-center text-[12.5px] text-subtle">No traces yet.</p>
                ) : (
                  recentTraces.map((trace) => (
                    <Link
                      key={trace.id}
                      href={`/dashboard/traces/${encodeURIComponent(trace.traceId)}`}
                      className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-elevated/40"
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                          trace.outcome === "failure"
                            ? "border-danger/30 bg-danger-soft text-danger"
                            : "border-line bg-elevated text-muted-foreground"
                        }`}
                      >
                        {trace.outcome === "failure" ? (
                          <TriangleAlert className="h-3.5 w-3.5" />
                        ) : (
                          <Clock3 className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] text-foreground">
                          {titleCase(trace.taskType ?? "unclassified")}
                        </p>
                        <p className="truncate font-mono text-[10.5px] text-subtle">
                          {trace.traceId}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[12px] tabular-nums text-foreground">
                          {formatUsd(trace.totalCostUsd, { decimals: 3 })}
                        </p>
                        <p className="text-[10.5px] text-subtle">
                          {formatRelative(trace.firstSeenAt)}
                        </p>
                      </div>
                    </Link>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between border-t border-line/70 px-5 py-3 text-[11.5px] text-subtle">
                <span>{formatNumber(counts.traces7d)} runs in the last 7 days</span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald" /> Ingesting
                </span>
              </div>
            </Card>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1 text-[11px] text-subtle">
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
  tone,
  icon,
}: {
  label: string;
  value: string;
  delta: React.ReactNode;
  hint: string;
  spark: number[];
  tone: "brand" | "cyan" | "emerald" | "amber";
  icon: React.ReactNode;
}) {
  return (
    <Card className="group relative overflow-hidden p-4 transition-colors hover:border-line">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11.5px] font-medium text-muted-foreground">{label}</p>
        {delta}
      </div>
      <p className="nan-kpi mt-3">{value}</p>
      <div className="mt-3 flex items-end justify-between gap-3">
        <span className="text-[10.5px] text-subtle">{hint}</span>
        <Sparkline values={spark} tone={tone} width={110} height={30} />
      </div>
      <div className="mt-3 flex items-center gap-1.5 border-t border-line/60 pt-2.5 text-[10.5px] text-subtle">
        <span className="text-brand-200/80">{icon}</span>
        <span className="truncate">{label}</span>
        <ArrowUpRight className="ml-auto h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
    </Card>
  );
}
