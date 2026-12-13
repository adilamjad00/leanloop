import { Badge, Card, EmptyState } from "@/components/ui";
import { getProjects, getReplayExperiments, getWorkspaceContext } from "@/lib/data";
import { formatNumber, formatRelative, formatUsd } from "@/lib/format";
import { ArrowUpRight, FlaskConical, GitCompare, Play, Trophy } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

function statusTone(status: string): "emerald" | "amber" | "danger" | "neutral" {
  if (status === "completed") return "emerald";
  if (status === "running" || status === "queued") return "amber";
  if (status === "failed" || status === "aborted_budget") return "danger";
  return "neutral";
}

export default async function ReplayLabPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; projectId?: string; traceId?: string; spanId?: string }>;
}) {
  const { error, projectId, traceId, spanId } = await searchParams;
  const workspace = await getWorkspaceContext();
  const [experiments, projects] = workspace
    ? await Promise.all([
        getReplayExperiments(workspace.workspaceId),
        getProjects(workspace.workspaceId),
      ])
    : [[], []];
  const canStart =
    workspace &&
    workspace.workspaceId === process.env.REPLAY_WORKSPACE_ID &&
    ["admin", "owner"].includes(workspace.role) &&
    projects.length > 0;

  const completed = experiments.filter((experiment) => experiment.status === "completed");
  const passed = completed.filter((experiment) => experiment.verdict === "pass");
  const totalSavings = completed.reduce(
    (acc, experiment) =>
      acc + ((experiment.originalCostUsd ?? 0) - (experiment.candidateCostUsd ?? 0)),
    0,
  );
  const winRate = completed.length ? (passed.length / completed.length) * 100 : 0;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">Observability</p>
          <h1 className="display-lg mt-1.5">Replay lab</h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Private preview for comparing cost and exact text or JSON output.
          </p>
        </div>
        <Link href="/docs/sdk" className="btn">
          <Play className="h-3.5 w-3.5" />
          How replays work
        </Link>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-[10.5px] uppercase tracking-[0.1em] text-subtle">Experiments</p>
          <p className="mt-2 text-[24px] font-semibold leading-none tabular-nums text-foreground">
            {experiments.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10.5px] uppercase tracking-[0.1em] text-subtle">Completed</p>
          <p className="mt-2 text-[24px] font-semibold leading-none tabular-nums text-emerald">
            {completed.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10.5px] uppercase tracking-[0.1em] text-subtle">Win rate</p>
          <p className="mt-2 text-[24px] font-semibold leading-none tabular-nums text-foreground">
            {completed.length ? `${winRate.toFixed(0)}%` : "—"}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10.5px] uppercase tracking-[0.1em] text-subtle">Measured savings</p>
          <p className="mt-2 text-[24px] font-semibold leading-none tabular-nums text-foreground">
            {completed.length ? formatUsd(totalSavings, { decimals: 2 }) : "—"}
          </p>
        </Card>
      </div>

      {canStart && (
        <Card className="p-5">
          <h2 className="text-sm font-semibold">Test a replay recipe</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Use a prompt you can send to the configured provider. Swap the model or cap the output,
            then compare exact text or JSON values.
          </p>
          {error && (
            <p role="alert" className="mt-3 text-sm text-amber">
              {error === "disabled"
                ? "Replay is disabled for this workspace."
                : error === "span"
                  ? "Choose a GPT-4o span from the selected project."
                  : error === "input"
                    ? "Check the project, trace ID, span ID, prompt, and budget."
                    : "Could not start the replay. Check the API and queue configuration."}
            </p>
          )}
          <form
            action="/dashboard/replay/start"
            method="post"
            className="mt-4 grid gap-3 text-sm sm:grid-cols-2"
          >
            <label>
              Project
              <select
                name="projectId"
                required
                defaultValue={projectId}
                className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2"
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Recipe
              <select
                name="recipe"
                defaultValue="swap_model"
                className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2"
              >
                <option value="swap_model">Swap GPT-4o for GPT-4o mini</option>
                <option value="cap_output_tokens">Cap GPT-4o output</option>
              </select>
            </label>
            <label>
              Comparison
              <select
                name="comparison"
                defaultValue="text"
                className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2"
              >
                <option value="text">Exact text</option>
                <option value="json">Equivalent JSON</option>
              </select>
            </label>
            <label>
              Candidate token cap
              <input
                name="maxOutputTokens"
                type="number"
                min={16}
                max={255}
                defaultValue={64}
                className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2"
              />
              <span className="mt-1 block text-xs text-subtle">
                Applies to the cap-output recipe.
              </span>
            </label>
            <label>
              Budget in USD
              <input
                name="budgetUsd"
                type="number"
                step="0.000001"
                min="0.000001"
                max="1"
                defaultValue="0.05"
                required
                className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2"
              />
            </label>
            <label>
              Trace ID
              <input
                name="traceId"
                defaultValue={traceId}
                required
                maxLength={256}
                className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2"
              />
            </label>
            <label>
              Span ID
              <input
                name="spanId"
                defaultValue={spanId}
                required
                maxLength={256}
                className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2"
              />
            </label>
            <label className="sm:col-span-2">
              Prompt
              <textarea
                name="prompt"
                maxLength={2000}
                required
                rows={3}
                className="mt-1 block w-full rounded-md border border-line bg-background px-3 py-2"
              />
            </label>
            <div>
              <button type="submit" className="btn-primary">
                Run comparison
              </button>
            </div>
          </form>
        </Card>
      )}

      {experiments.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            icon={<FlaskConical className="h-7 w-7" />}
            title="No replay experiments yet"
            description="Pick an open finding, define a fix recipe, and run it against a sample of real traces. LeanLoop compares cost, latency and answer quality before you change production."
            action={
              <div className="flex gap-2">
                <Link href="/dashboard/findings" className="btn-primary">
                  Choose a finding <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/docs/sdk" className="btn">
                  Replay API
                </Link>
              </div>
            }
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="border-b border-line/70 px-5 py-4">
            <h2 className="text-[14px] font-semibold text-foreground">Experiments</h2>
            <p className="mt-0.5 text-[11.5px] text-subtle">Newest first</p>
          </div>
          <div className="divide-y divide-line/50">
            {experiments.map((experiment) => {
              const savings =
                (experiment.originalCostUsd ?? 0) - (experiment.candidateCostUsd ?? 0);
              return (
                <Link
                  key={experiment.id}
                  href={`/dashboard/replay/${experiment.id}`}
                  className="flex flex-wrap items-center gap-3 px-5 py-3.5 transition-colors hover:bg-elevated/40"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-elevated text-brand-200">
                    <GitCompare className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[12.5px] text-foreground">
                        {experiment.judgeModel} · {experiment.sampleSize} samples
                      </p>
                      <Badge tone={statusTone(experiment.status)}>{experiment.status}</Badge>
                      {experiment.verdict && (
                        <Badge
                          tone={
                            experiment.verdict === "pass"
                              ? "emerald"
                              : experiment.verdict === "fail"
                                ? "danger"
                                : "neutral"
                          }
                        >
                          {experiment.verdict}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-subtle">
                      {formatNumber(experiment.win)} wins · {formatNumber(experiment.tie)} ties ·{" "}
                      {formatNumber(experiment.loss)} losses · created{" "}
                      {formatRelative(experiment.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[12px] font-medium tabular-nums text-emerald">
                      {savings >= 0 ? "+" : "−"}
                      {formatUsd(Math.abs(savings), { decimals: 3 })}
                    </p>
                    <p className="text-[10.5px] text-subtle">per sample</p>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-subtle" />
                </Link>
              );
            })}
          </div>
        </Card>
      )}

      <div className="flex items-center gap-2 px-1 text-[11px] text-subtle">
        <Trophy className="h-3 w-3" />A pass requires equivalent output and a lower estimated cost.
      </div>
    </div>
  );
}
