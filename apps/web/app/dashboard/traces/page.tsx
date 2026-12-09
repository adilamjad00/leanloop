import { Badge, Card, EmptyState } from "@/components/ui";
import { getTaskTypes, getTraces, getWorkspaceContext } from "@/lib/data";
import { formatDuration, formatNumber, formatRelative, formatUsd, titleCase } from "@/lib/format";
import { ArrowUpRight, CheckCircle2, Search, Timer, TriangleAlert, Workflow } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function TracesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; task?: string; outcome?: string }>;
}) {
  const workspace = await getWorkspaceContext();
  if (!workspace) {
    return (
      <Card className="p-8">
        <EmptyState
          icon={<Workflow className="h-7 w-7" />}
          title="No workspace yet"
          description="Create a workspace and ingest your first trace to inspect agent runs here."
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
  const search = params.search?.trim() ?? "";
  const task = params.task ?? "all";
  const outcome = params.outcome ?? "all";

  const [traces, taskTypes] = await Promise.all([
    getTraces(workspace.workspaceId, {
      search: search || undefined,
      taskType: task,
      outcome,
      limit: 60,
    }),
    getTaskTypes(workspace.workspaceId),
  ]);

  const totalCost = traces.reduce((acc, trace) => acc + trace.totalCostUsd, 0);
  const failures = traces.filter((trace) => trace.outcome === "failure").length;
  const durations = traces
    .map((trace) => trace.durationMs)
    .filter((value): value is number => typeof value === "number");
  const avgDuration = durations.length
    ? durations.reduce((acc, value) => acc + value, 0) / durations.length
    : 0;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">Observability</p>
          <h1 className="display-lg mt-1.5">Traces</h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Every agent run with its spans, tokens, outcome and cost.
          </p>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-elevated text-brand-200">
            <Workflow className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.1em] text-subtle">Runs in view</p>
            <p className="text-[20px] font-semibold leading-tight tabular-nums text-foreground">
              {formatNumber(traces.length)}
            </p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-elevated text-cyan">
            <Timer className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.1em] text-subtle">Avg duration</p>
            <p className="text-[20px] font-semibold leading-tight tabular-nums text-foreground">
              {formatDuration(avgDuration)}
            </p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
              failures > 0
                ? "border-danger/30 bg-danger-soft text-danger"
                : "border-emerald/30 bg-emerald-soft text-emerald"
            }`}
          >
            {failures > 0 ? (
              <TriangleAlert className="h-4 w-4" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
          </span>
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.1em] text-subtle">Failures / spend</p>
            <p className="text-[20px] font-semibold leading-tight tabular-nums text-foreground">
              {failures} · {formatUsd(totalCost, { decimals: 2 })}
            </p>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <form
          method="get"
          className="flex flex-wrap items-center gap-2 border-b border-line/70 p-3"
        >
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-subtle" />
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Search trace ID or agent name…"
              className="input py-1.5 pl-8 text-[12px]"
            />
          </div>

          <select
            name="task"
            defaultValue={task}
            className="rounded-md border border-line bg-surface px-2 py-1.5 text-[12px] text-muted-foreground focus:border-brand/70 focus:outline-none"
          >
            <option value="all">All task types</option>
            {taskTypes.map((type) => (
              <option key={type} value={type}>
                {titleCase(type)}
              </option>
            ))}
          </select>

          <select
            name="outcome"
            defaultValue={outcome}
            className="rounded-md border border-line bg-surface px-2 py-1.5 text-[12px] text-muted-foreground focus:border-brand/70 focus:outline-none"
          >
            <option value="all">Any outcome</option>
            <option value="success">Success</option>
            <option value="failure">Failure</option>
            <option value="unknown">Unknown</option>
          </select>

          <button type="submit" className="btn px-3 py-1.5 text-[12px]">
            Filter
          </button>
          {(search || task !== "all" || outcome !== "all") && (
            <Link href="/dashboard/traces" className="btn-ghost px-2 py-1.5 text-[12px]">
              Reset
            </Link>
          )}
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-line/70 bg-surface/60 text-[10.5px] uppercase tracking-[0.08em] text-subtle">
                <th className="px-5 py-2.5 font-medium">Trace</th>
                <th className="px-3 py-2.5 font-medium">Task</th>
                <th className="px-3 py-2.5 font-medium">Outcome</th>
                <th className="px-3 py-2.5 text-right font-medium">Spans</th>
                <th className="px-3 py-2.5 text-right font-medium">Duration</th>
                <th className="px-3 py-2.5 text-right font-medium">Cost</th>
                <th className="px-5 py-2.5 text-right font-medium">When</th>
              </tr>
            </thead>
            <tbody>
              {traces.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <p className="text-[13px] text-muted-foreground">
                      No traces match these filters.
                    </p>
                    <Link
                      href="/docs/quickstart"
                      className="mt-2 inline-block text-[12px] text-brand-200"
                    >
                      Send a test trace →
                    </Link>
                  </td>
                </tr>
              ) : (
                traces.map((trace) => (
                  <tr
                    key={trace.id}
                    className="group border-b border-line/50 text-[12.5px] transition-colors hover:bg-elevated/40"
                  >
                    <td className="px-5 py-3">
                      <Link
                        href={`/dashboard/traces/${encodeURIComponent(trace.traceId)}`}
                        className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-brand-200 hover:text-brand-100"
                      >
                        {trace.traceId.length > 22
                          ? `${trace.traceId.slice(0, 22)}…`
                          : trace.traceId}
                        <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                      </Link>
                      <p className="mt-0.5 text-[10.5px] text-subtle">
                        {trace.agentName ?? "Unassigned agent"}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">
                      {titleCase(trace.taskType ?? "unclassified")}
                    </td>
                    <td className="px-3 py-3">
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
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-muted-foreground">
                      {trace.spanCount}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-muted-foreground">
                      {formatDuration(trace.durationMs ?? 0)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-foreground">
                      {formatUsd(trace.totalCostUsd, { decimals: 4 })}
                    </td>
                    <td className="px-5 py-3 text-right text-subtle">
                      {formatRelative(trace.firstSeenAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-line/70 px-5 py-3 text-[11.5px] text-subtle">
          <span>
            Showing {traces.length} of {formatNumber(traces.length)} loaded runs
          </span>
          <span>Newest first · UTC</span>
        </div>
      </Card>
    </div>
  );
}
