import { Badge, Card, EmptyState, Meter } from "@/components/ui";
import { getFindings, getWorkspaceContext } from "@/lib/data";
import { detectorLabel, formatNumber, formatRelative, formatUsd } from "@/lib/format";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  FileBarChart,
  Filter,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "accepted", label: "Accepted" },
  { value: "fixed", label: "Fixed" },
];

function statusTone(status: string): "emerald" | "amber" | "neutral" | "brand" {
  if (status === "fixed" || status === "verified") return "emerald";
  if (status === "accepted") return "amber";
  if (status === "open") return "brand";
  return "neutral";
}

export default async function FindingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; detector?: string }>;
}) {
  const workspace = await getWorkspaceContext();
  if (!workspace) {
    return (
      <Card className="p-8">
        <EmptyState
          icon={<TriangleAlert className="h-7 w-7" />}
          title="No workspace yet"
          description="Connect a workspace and ingest a trace to start surfacing waste findings."
          action={
            <Link href="/dashboard/settings" className="btn-primary">
              Open settings
            </Link>
          }
        />
      </Card>
    );
  }

  const params = await searchParams;
  const all = await getFindings(workspace.workspaceId);
  const status = params.status && params.status !== "all" ? params.status : "all";
  const detector = params.detector ?? "all";

  const filtered = all.filter(
    (finding) =>
      (status === "all" || finding.status === status) &&
      (detector === "all" || finding.detectorId === detector),
  );

  const open = all.filter((f) => f.status === "open" || f.status === "accepted");
  const recoverable = open.reduce((acc, f) => acc + f.estMonthlySavingsUsd, 0);
  const highConfidence = open.filter((f) => f.confidence === "high").length;
  const fixed = all.filter((f) => f.status === "fixed" || f.status === "verified").length;
  const maxSavings = Math.max(1, ...open.map((f) => f.estMonthlySavingsUsd));
  const detectors = [...new Set(all.map((f) => f.detectorId))].sort();

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">Quality</p>
          <h1 className="display-lg mt-1.5">Findings</h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Waste issues ranked by estimated monthly savings, with the evidence behind each one.
          </p>
        </div>
        <Link href="/dashboard/report" className="btn">
          <FileBarChart className="h-3.5 w-3.5" />
          Open waste report
        </Link>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-[11px] text-subtle">
            <CircleDollarSign className="h-3.5 w-3.5" /> Recoverable spend
          </div>
          <p className="mt-2 text-[26px] font-semibold leading-none tabular-nums text-foreground">
            {formatUsd(recoverable, { decimals: 2 })}
            <span className="ml-1 text-[12px] font-normal text-subtle">/mo</span>
          </p>
          <p className="mt-1.5 text-[11px] text-subtle">Across {open.length} open findings</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-[11px] text-subtle">
            <ShieldCheck className="h-3.5 w-3.5" /> High confidence
          </div>
          <p className="mt-2 text-[26px] font-semibold leading-none tabular-nums text-foreground">
            {highConfidence}
          </p>
          <p className="mt-1.5 text-[11px] text-subtle">Backed by trace-level evidence</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-[11px] text-subtle">
            <CheckCircle2 className="h-3.5 w-3.5" /> Verified fixes
          </div>
          <p className="mt-2 text-[26px] font-semibold leading-none tabular-nums text-foreground">
            {fixed}
          </p>
          <p className="mt-1.5 text-[11px] text-subtle">Stopped reproducing after release</p>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
          {STATUS_FILTERS.map((item) => {
            const active = status === item.value;
            const href = `/dashboard/findings?status=${item.value}${
              detector !== "all" ? `&detector=${detector}` : ""
            }`;
            return (
              <Link
                key={item.value}
                href={href}
                className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                  active ? "bg-elevated text-foreground" : "text-subtle hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <form method="get" className="flex items-center gap-2">
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <div className="flex items-center gap-1.5 rounded-md border border-line bg-surface px-2">
            <Filter className="h-3 w-3 text-subtle" />
            <select
              name="detector"
              defaultValue={detector}
              className="bg-transparent py-1.5 text-[11.5px] text-muted-foreground focus:outline-none"
            >
              <option value="all">All detectors</option>
              {detectors.map((id) => (
                <option key={id} value={id}>
                  {detectorLabel(id)}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn px-2.5 py-1.5 text-[11.5px]">
            Apply
          </button>
        </form>

        <span className="ml-auto text-[11px] text-subtle">
          {filtered.length} of {all.length} findings
        </span>
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <Card className="p-8">
            <EmptyState
              icon={<CheckCircle2 className="h-7 w-7" />}
              title="Nothing here"
              description="No findings match this filter. Try a different status or detector."
              action={
                <Link href="/dashboard/findings" className="btn">
                  Clear filters
                </Link>
              }
            />
          </Card>
        ) : (
          filtered.map((finding) => {
            const recipe = finding.fixRecipe as
              | { summary?: string; steps?: string[] }
              | null
              | undefined;
            const steps = recipe?.steps ?? [];
            return (
              <Card key={finding.id} className="overflow-hidden">
                <div className="flex flex-wrap items-start gap-4 p-5">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                      finding.status === "fixed" || finding.status === "verified"
                        ? "border-emerald/30 bg-emerald-soft text-emerald"
                        : finding.estMonthlySavingsUsd >= 30
                          ? "border-danger/30 bg-danger-soft text-danger"
                          : "border-amber/30 bg-amber-soft text-amber"
                    }`}
                  >
                    {finding.status === "fixed" || finding.status === "verified" ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <TriangleAlert className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/findings/${finding.id}`}
                        className="text-[14px] font-medium text-foreground hover:text-brand-200"
                      >
                        {finding.title}
                      </Link>
                      <Badge tone={statusTone(finding.status)}>{finding.status}</Badge>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-subtle">
                      <span className="font-mono text-[10.5px] text-muted-foreground">
                        {finding.detectorId}
                      </span>
                      <span>{formatNumber(finding.occurrences30d)} occurrences / 30d</span>
                      <span>{finding.confidence} confidence</span>
                      {finding.sampleTraceIds[0] && (
                        <Link
                          href={`/dashboard/traces/${encodeURIComponent(finding.sampleTraceIds[0])}`}
                          className="text-cyan hover:underline"
                        >
                          View example trace
                        </Link>
                      )}
                      <span>last seen {formatRelative(finding.lastSeenAt)}</span>
                      {finding.taskTypes.length > 0 && (
                        <span className="truncate">{finding.taskTypes.slice(0, 3).join(", ")}</span>
                      )}
                    </div>

                    <div className="mt-3 max-w-xl">
                      <Meter
                        value={(finding.estMonthlySavingsUsd / maxSavings) * 100}
                        tone={finding.status === "fixed" ? "emerald" : "brand"}
                      />
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-[19px] font-semibold tabular-nums text-emerald">
                      {formatUsd(finding.estMonthlySavingsUsd, { decimals: 2 })}
                      <span className="text-[11px] font-normal text-subtle">/mo</span>
                    </p>
                    <p className="text-[10.5px] text-subtle">estimated savings</p>
                  </div>
                </div>

                {(finding.explanationMd || steps.length > 0) && (
                  <details className="group border-t border-line/60">
                    <summary className="flex cursor-pointer list-none items-center gap-1.5 px-5 py-2.5 text-[11.5px] font-medium text-muted-foreground hover:text-foreground">
                      <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
                      What happened and how to fix it
                    </summary>
                    <div className="grid gap-5 px-5 pb-5 pt-1 md:grid-cols-2">
                      <div>
                        <p className="section-label">Evidence</p>
                        <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
                          {finding.explanationMd ?? "No explanation was recorded for this finding."}
                        </p>
                      </div>
                      <div className="rounded-lg border border-line/70 bg-surface p-4">
                        <p className="section-label">Fix recipe</p>
                        <p className="mt-2 text-[12.5px] font-medium text-foreground">
                          {recipe?.summary ??
                            "Review the finding and apply the recommended change."}
                        </p>
                        {steps.length > 0 && (
                          <ol className="mt-3 space-y-1.5">
                            {steps.map((step, index) => (
                              <li
                                key={step}
                                className="flex gap-2 text-[12px] leading-relaxed text-muted-foreground"
                              >
                                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-elevated text-[9.5px] font-semibold text-brand-200">
                                  {index + 1}
                                </span>
                                {step}
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    </div>
                  </details>
                )}
              </Card>
            );
          })
        )}
      </div>

      <div className="flex items-center justify-between px-1 pt-1 text-[11px] text-subtle">
        <p>
          Detectors run on every assembled trace. Findings close automatically after 14 clean days.
        </p>
        <Link
          href="/docs/detectors"
          className="inline-flex items-center gap-1 hover:text-muted-foreground"
        >
          Detector catalogue <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
