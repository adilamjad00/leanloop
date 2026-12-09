import { CopyButton } from "@/components/copy-button";
import { Badge, Card } from "@/components/ui";
import { getTraceDetail, getWorkspaceContext } from "@/lib/data";
import { formatDuration, formatNumber, formatPercent, formatUsd, titleCase } from "@/lib/format";
import { ArrowLeft, Bot, CircleDollarSign, Clock3, Cpu, Hash } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

const KIND_TONE: Record<string, string> = {
  llm: "bg-brand/20 border-brand/30 text-brand-200",
  tool: "bg-cyan-soft border-cyan/30 text-cyan",
  retrieval: "bg-amber-soft border-amber/30 text-amber",
  agent: "bg-emerald-soft border-emerald/30 text-emerald",
};

function tokenTotal(
  spans: {
    inputTokens: number | null;
    outputTokens: number | null;
    cacheReadTokens: number | null;
  }[],
) {
  return spans.reduce(
    (acc, span) =>
      acc + (span.inputTokens ?? 0) + (span.outputTokens ?? 0) + (span.cacheReadTokens ?? 0),
    0,
  );
}

export default async function TraceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const workspace = await getWorkspaceContext();
  const { id } = await params;
  const detail = workspace
    ? await getTraceDetail(workspace.workspaceId, decodeURIComponent(id))
    : null;

  if (!detail) notFound();

  const { trace, spans } = detail;
  const startMs = Math.min(...spans.map((span) => span.startTime.getTime()));
  const endMs = Math.max(...spans.map((span) => span.endTime.getTime()));
  const totalMs = Math.max(1, endMs - startMs);
  const totalCost = Number(trace.totalCostUsd ?? 0);
  const models = [...new Set(spans.map((span) => span.model).filter(Boolean))] as string[];
  const errorSpans = spans.filter((span) => span.status === "error");

  const costByModel = models
    .map((model) => ({
      model,
      cost: spans
        .filter((span) => span.model === model)
        .reduce((acc, span) => acc + Number(span.costUsd ?? 0), 0),
      calls: spans.filter((span) => span.model === model).length,
      input: spans
        .filter((span) => span.model === model)
        .reduce((acc, span) => acc + (span.inputTokens ?? 0), 0),
      output: spans
        .filter((span) => span.model === model)
        .reduce((acc, span) => acc + (span.outputTokens ?? 0), 0),
    }))
    .sort((a, b) => b.cost - a.cost);

  return (
    <div className="space-y-5">
      <Link
        href="/dashboard/traces"
        className="inline-flex items-center gap-1.5 text-[11.5px] text-subtle hover:text-muted-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All traces
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="section-label">Trace</p>
            <Badge
              tone={
                trace.outcome === "failure"
                  ? "danger"
                  : trace.outcome === "success"
                    ? "emerald"
                    : "neutral"
              }
            >
              {trace.outcome ?? "unknown"}
            </Badge>
            {trace.environment && <Badge>{trace.environment}</Badge>}
          </div>
          <h1 className="mt-2 break-all font-mono text-[19px] font-medium tracking-tight text-foreground">
            {trace.traceId}
          </h1>
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">
            {titleCase(trace.taskType ?? "Unclassified task")} ·{" "}
            {trace.agentName ?? "Unassigned agent"} · {trace.release ?? "no release tag"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CopyButton value={trace.traceId} label="Copy ID" />
          {trace.spanCount > 0 && (
            <span className="chip">
              <Hash className="h-3 w-3" /> {trace.spanCount} spans
            </span>
          )}
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={<CircleDollarSign className="h-3.5 w-3.5" />}
          label="Total cost"
          value={formatUsd(totalCost, { decimals: 4 })}
        />
        <Stat
          icon={<Clock3 className="h-3.5 w-3.5" />}
          label="Wall time"
          value={formatDuration(trace.durationMs ?? totalMs)}
        />
        <Stat
          icon={<Bot className="h-3.5 w-3.5" />}
          label="Models"
          value={models.length > 0 ? String(models.length) : "—"}
          hint={models.join(", ")}
        />
        <Stat
          icon={<Cpu className="h-3.5 w-3.5" />}
          label="Tokens"
          value={formatNumber(tokenTotal(spans))}
          hint={`${formatNumber(trace.inputTokens ?? 0)} in / ${formatNumber(trace.outputTokens ?? 0)} out`}
        />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-5 py-4">
          <div>
            <h2 className="text-[14px] font-semibold text-foreground">Span timeline</h2>
            <p className="mt-0.5 text-[11.5px] text-subtle">
              {spans.length} spans · {formatDuration(totalMs)} total
              {errorSpans.length > 0 ? ` · ${errorSpans.length} errored` : ""}
            </p>
          </div>
          <div className="flex items-center gap-3 text-[10.5px] text-subtle">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-300" /> LLM
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan" /> Tool
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-amber" /> Retrieval
            </span>
          </div>
        </div>

        <div className="divide-y divide-line/50">
          {spans.map((span) => {
            const offset = ((span.startTime.getTime() - startMs) / totalMs) * 100;
            const width = Math.max(
              1.5,
              ((span.endTime.getTime() - span.startTime.getTime()) / totalMs) * 100,
            );
            const tone = KIND_TONE[span.kind] ?? "bg-elevated border-line text-muted-foreground";
            return (
              <div key={span.spanId} className="px-5 py-3 transition-colors hover:bg-elevated/30">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${tone}`}
                  >
                    {span.kind}
                  </span>
                  <span className="text-[12.5px] text-foreground">{span.name}</span>
                  {span.model && (
                    <span className="font-mono text-[10.5px] text-muted-foreground">
                      {span.model}
                    </span>
                  )}
                  {span.kind === "llm" &&
                    span.model === "gpt-4o" &&
                    ["owner", "admin"].includes(workspace?.role ?? "") && (
                      <Link
                        className="text-xs text-cyan hover:underline"
                        href={{
                          pathname: "/dashboard/replay",
                          query: {
                            projectId: trace.projectId,
                            traceId: trace.traceId,
                            spanId: span.spanId,
                          },
                        }}
                      >
                        Test replay recipe
                      </Link>
                    )}
                  {span.status === "error" && (
                    <Badge tone="danger">{span.errorClass ?? "error"}</Badge>
                  )}
                  <span className="ml-auto text-[11px] tabular-nums text-subtle">
                    {formatUsd(Number(span.costUsd ?? 0), { decimals: 4 })} ·{" "}
                    {formatDuration(span.endTime.getTime() - span.startTime.getTime())}
                  </span>
                </div>

                <div className="relative mt-2 h-4 overflow-hidden rounded-sm bg-surface">
                  <div className="absolute inset-y-0 left-0 w-full bg-[repeating-linear-gradient(90deg,transparent,transparent_39px,rgba(255,255,255,0.04)_40px)]" />
                  <div
                    className={`absolute inset-y-0 rounded-sm ${
                      span.kind === "llm"
                        ? "bg-brand/70"
                        : span.kind === "tool"
                          ? "bg-cyan/60"
                          : span.kind === "retrieval"
                            ? "bg-amber/60"
                            : "bg-emerald/60"
                    }`}
                    style={{ left: `${offset}%`, width: `${width}%` }}
                    title={`${span.name} · ${formatDuration(span.endTime.getTime() - span.startTime.getTime())}`}
                  />
                </div>

                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[10.5px] text-subtle">
                  <span>in {formatNumber(span.inputTokens ?? 0)}</span>
                  <span>out {formatNumber(span.outputTokens ?? 0)}</span>
                  {(span.cacheReadTokens ?? 0) > 0 && (
                    <span className="text-emerald">
                      cached {formatNumber(span.cacheReadTokens ?? 0)}
                    </span>
                  )}
                  {(span.resultTokens ?? 0) > 0 && (
                    <span>result {formatNumber(span.resultTokens ?? 0)}</span>
                  )}
                  <span>
                    {formatPercent(((span.endTime.getTime() - startMs) / totalMs) * 100, 0)} into
                    run
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="border-b border-line/70 px-5 py-3.5">
            <h2 className="text-[14px] font-semibold text-foreground">Model breakdown</h2>
            <p className="mt-0.5 text-[11.5px] text-subtle">
              Cost and tokens per model in this run
            </p>
          </div>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-line/60 bg-surface/50 text-[10px] uppercase tracking-[0.08em] text-subtle">
                <th className="px-5 py-2 font-medium">Model</th>
                <th className="px-3 py-2 text-right font-medium">Calls</th>
                <th className="px-3 py-2 text-right font-medium">Tokens</th>
                <th className="px-5 py-2 text-right font-medium">Cost</th>
              </tr>
            </thead>
            <tbody>
              {costByModel.map((row) => (
                <tr key={row.model} className="border-b border-line/40 text-[12px]">
                  <td className="px-5 py-2.5 font-mono text-[11px] text-foreground">{row.model}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                    {row.calls}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                    {formatNumber(row.input + row.output)}
                  </td>
                  <td className="px-5 py-2.5 text-right tabular-nums text-foreground">
                    {formatUsd(row.cost, { decimals: 4 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="p-5">
          <h2 className="text-[14px] font-semibold text-foreground">Run context</h2>
          <dl className="mt-3 space-y-2.5 text-[12px]">
            <Row label="Outcome source" value={trace.outcomeSource ?? "not recorded"} />
            <Row
              label="Outcome score"
              value={trace.outcomeScore ? Number(trace.outcomeScore).toFixed(3) : "—"}
            />
            <Row label="Environment" value={trace.environment ?? "production"} />
            <Row label="Release" value={trace.release ?? "—"} />
            <Row label="Started" value={trace.firstSeenAt.toLocaleString("en-US")} />
            <Row label="External task" value={trace.externalTaskId ?? "—"} />
            <Row label="Cache reads" value={`${formatNumber(trace.cacheReadTokens ?? 0)} tokens`} />
          </dl>
        </Card>
      </div>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.1em] text-subtle">
        {icon} {label}
      </div>
      <p className="mt-2 truncate text-[21px] font-semibold leading-none tabular-nums text-foreground">
        {value}
      </p>
      {hint && <p className="mt-1.5 truncate text-[10.5px] text-subtle">{hint}</p>}
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line/40 pb-2 last:border-0">
      <dt className="text-subtle">{label}</dt>
      <dd className="max-w-[60%] truncate text-right font-mono text-[11px] text-muted-foreground">
        {value}
      </dd>
    </div>
  );
}
