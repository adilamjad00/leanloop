import { Badge, Card, EmptyState, Meter } from "@/components/ui";
import { getFindings, getOverview, getWorkspaceContext } from "@/lib/data";
import { detectorLabel, formatNumber, formatPercent, formatUsd, titleCase } from "@/lib/format";
import {
  ArrowRight,
  ArrowUpRight,
  CircleDollarSign,
  Download,
  FileText,
  Sparkles,
  Target,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ReportPage() {
  const workspace = await getWorkspaceContext();
  if (!workspace) {
    return (
      <Card className="p-8">
        <EmptyState
          icon={<FileText className="h-7 w-7" />}
          title="No workspace yet"
          description="Once traces are ingested, this page becomes a shareable waste report."
          action={
            <Link href="/docs/quickstart" className="btn-primary">
              Read the quickstart
            </Link>
          }
        />
      </Card>
    );
  }

  const [overview, findings] = await Promise.all([
    getOverview(workspace.workspaceId),
    getFindings(workspace.workspaceId),
  ]);

  const open = findings
    .filter((f) => f.status === "open" || f.status === "accepted")
    .sort((a, b) => b.estMonthlySavingsUsd - a.estMonthlySavingsUsd);
  const fixed = findings.filter((f) => f.status === "fixed" || f.status === "verified");
  const recoverable = open.reduce((acc, f) => acc + f.estMonthlySavingsUsd, 0);
  const captured = fixed.reduce((acc, f) => acc + f.estMonthlySavingsUsd, 0);
  // Savings are monthly estimates and spend30d is a 30-day window, so the two
  // are comparable. Clamp the share so noisy seed or partial data can never
  // render a nonsensical "more than 100% of spend" claim.
  const reduction = Math.min(100, (recoverable / Math.max(overview.kpis.spend30d, 0.01)) * 100);

  const categories = new Map<
    string,
    { findings: number; occurrences: number; savings: number; detectorId: string }
  >();
  for (const finding of open) {
    const entry = categories.get(finding.detectorId) ?? {
      findings: 0,
      occurrences: 0,
      savings: 0,
      detectorId: finding.detectorId,
    };
    entry.findings += 1;
    entry.occurrences += finding.occurrences30d;
    entry.savings += finding.estMonthlySavingsUsd;
    categories.set(finding.detectorId, entry);
  }
  const ranked = [...categories.values()].sort((a, b) => b.savings - a.savings);

  const quickWins = open.filter((f) => f.confidence === "high").slice(0, 3);
  const structural = open.filter((f) => f.confidence !== "high").slice(0, 3);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">Report</p>
          <h1 className="display-lg mt-1.5">Waste report</h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            A point-in-time analysis of {workspace.workspaceName}, ready to share with your team.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/dashboard/report/export?format=md" className="btn" download>
            <Download className="h-3.5 w-3.5" />
            Markdown
          </a>
          <a href="/dashboard/report/export?format=pdf" className="btn-primary" download>
            <FileText className="h-3.5 w-3.5" />
            Export PDF
          </a>
        </div>
      </header>

      <Card className="relative overflow-hidden p-6">
        <div className="pointer-events-none absolute inset-0 bg-hero-glow opacity-40" />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-xl">
            <Badge tone="brand">
              <Sparkles className="h-3 w-3" /> Executive summary
            </Badge>
            <p className="mt-3 font-display text-[1.75rem] leading-tight text-foreground">
              {open.length === 0
                ? "Your agents are running clean."
                : `${formatUsd(recoverable, { decimals: 2 })} of monthly spend is recoverable.`}
            </p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
              {open.length === 0
                ? `No open findings across ${formatNumber(overview.counts.traces30d)} runs. LeanLoop will keep watching for loops, redundant calls and context bloat.`
                : `${open.length} open findings across ${formatNumber(overview.counts.traces30d)} runs would cut about ${reduction.toFixed(1)}% of the ${formatUsd(overview.kpis.spend30d, { decimals: 0 })} spent in the last 30 days. ${fixed.length} fixes already verified ${formatUsd(captured, { decimals: 2 })}/mo.`}
            </p>
          </div>
          <div className="grid min-w-[300px] flex-1 grid-cols-3 gap-3">
            <Metric
              label="Recoverable"
              value={formatUsd(recoverable, { decimals: 0 })}
              tone="emerald"
            />
            <Metric label="Open findings" value={String(open.length)} tone="amber" />
            <Metric
              label="Verified saved"
              value={formatUsd(captured, { decimals: 0 })}
              tone="brand"
            />
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[14px] font-semibold text-foreground">Findings by category</h2>
              <p className="mt-0.5 text-[11.5px] text-subtle">Where the waste concentrates</p>
            </div>
            <span className="text-[11px] text-subtle">{ranked.length} categories</span>
          </div>

          <div className="mt-4 space-y-4">
            {ranked.length === 0 ? (
              <p className="py-8 text-center text-[12.5px] text-subtle">
                No open categories. Run more traces to keep the report current.
              </p>
            ) : (
              ranked.map((category) => (
                <div key={category.detectorId}>
                  <div className="flex items-center justify-between gap-3 text-[12px]">
                    <span className="text-foreground">{detectorLabel(category.detectorId)}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {formatUsd(category.savings, { decimals: 2 })}/mo
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <Meter
                      value={(category.savings / Math.max(ranked[0]?.savings ?? 1, 1)) * 100}
                    />
                  </div>
                  <p className="mt-1 text-[10.5px] text-subtle">
                    {category.findings} finding{category.findings === 1 ? "" : "s"} ·{" "}
                    {formatNumber(category.occurrences)} occurrences
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[14px] font-semibold text-foreground">Cost centres</h2>
              <p className="mt-0.5 text-[11.5px] text-subtle">
                Spend, volume and reliability by task type
              </p>
            </div>
            <span className="chip">
              <Target className="h-3 w-3" /> 30 days
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-line/60 text-[10px] uppercase tracking-[0.08em] text-subtle">
                  <th className="py-2 font-medium">Task</th>
                  <th className="py-2 text-right font-medium">Runs</th>
                  <th className="py-2 text-right font-medium">Success</th>
                  <th className="py-2 text-right font-medium">Avg cost</th>
                  <th className="py-2 text-right font-medium">Spend</th>
                </tr>
              </thead>
              <tbody>
                {overview.tasks.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[12px] text-subtle">
                      No tasks recorded yet.
                    </td>
                  </tr>
                ) : (
                  overview.tasks.map((task) => (
                    <tr key={task.taskType} className="border-b border-line/40 text-[12px]">
                      <td className="py-2.5 text-foreground">{titleCase(task.taskType)}</td>
                      <td className="py-2.5 text-right tabular-nums text-muted-foreground">
                        {formatNumber(task.traces)}
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-muted-foreground">
                        {formatPercent(task.successRate, 1)}
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-muted-foreground">
                        {formatUsd(task.avgCost, { decimals: 4 })}
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-foreground">
                        {formatUsd(task.totalCost, { decimals: 2 })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <RoadmapCard
          title="Quick wins"
          subtitle="High confidence, low-risk changes"
          findings={quickWins}
          tone="emerald"
        />
        <RoadmapCard
          title="Structural fixes"
          subtitle="Larger changes with compounding savings"
          findings={structural}
          tone="amber"
        />
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-elevated text-brand-200">
            <CircleDollarSign className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-[13.5px] font-semibold text-foreground">
              How savings are estimated
            </h3>
            <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-subtle">
              Each finding multiplies observed wasted tokens or calls by the provider rate for that
              model, then normalises to 30 days. Reported usage wins over computed estimates, and
              verified fixes replace projections with measured savings.
            </p>
          </div>
        </div>
        <Link href="/docs/detectors" className="btn shrink-0">
          Detector methodology <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-[11px] text-subtle">
        <p>
          Report generated{" "}
          {new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })} ·{" "}
          {workspace.workspaceName}
        </p>
        <Link
          href="/dashboard/findings"
          className="inline-flex items-center gap-1 hover:text-muted-foreground"
        >
          Open findings queue <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "emerald" | "amber" | "brand";
}) {
  const colors = {
    emerald: "text-emerald",
    amber: "text-amber",
    brand: "text-brand-200",
  };
  return (
    <div className="rounded-lg border border-line/70 bg-surface p-3">
      <p className="text-[10px] uppercase tracking-[0.08em] text-subtle">{label}</p>
      <p className={`mt-1.5 text-[18px] font-semibold leading-none tabular-nums ${colors[tone]}`}>
        {value}
      </p>
    </div>
  );
}

function RoadmapCard({
  title,
  subtitle,
  findings,
  tone,
}: {
  title: string;
  subtitle: string;
  findings: Awaited<ReturnType<typeof getFindings>>;
  tone: "emerald" | "amber";
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[14px] font-semibold text-foreground">{title}</h2>
          <p className="mt-0.5 text-[11.5px] text-subtle">{subtitle}</p>
        </div>
        <Badge tone={tone}>{findings.length}</Badge>
      </div>
      <div className="mt-3 space-y-2">
        {findings.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-[12px] text-subtle">
            Nothing queued here.
          </p>
        ) : (
          findings.map((finding) => (
            <div
              key={finding.id}
              className="flex items-start gap-3 rounded-lg border border-line/60 bg-surface/60 p-3"
            >
              <TriangleAlert
                className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${tone === "emerald" ? "text-emerald" : "text-amber"}`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[12px] text-foreground">{finding.title}</p>
                <p className="mt-0.5 text-[10.5px] text-subtle">
                  {detectorLabel(finding.detectorId)} · {formatNumber(finding.occurrences30d)}{" "}
                  occurrences
                </p>
              </div>
              <span className="shrink-0 text-[11.5px] font-medium tabular-nums text-emerald">
                {formatUsd(finding.estMonthlySavingsUsd, { decimals: 2 })}
              </span>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
