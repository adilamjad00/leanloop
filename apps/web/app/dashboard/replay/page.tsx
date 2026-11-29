import Link from "next/link";
import { ArrowUpRight, FlaskConical, GitCompare, Play, Trophy } from "lucide-react";
import { Badge, Card, EmptyState } from "@/components/ui";
import { getReplayExperiments, getWorkspaceContext } from "@/lib/data";
import { formatNumber, formatRelative, formatUsd } from "@/lib/format";

export const dynamic = "force-dynamic";

function statusTone(status: string): "emerald" | "amber" | "danger" | "neutral" {
  if (status === "completed") return "emerald";
  if (status === "running" || status === "queued") return "amber";
  if (status === "failed" || status === "aborted_budget") return "danger";
  return "neutral";
}

export default async function ReplayLabPage() {
  const workspace = await getWorkspaceContext();
  const experiments = workspace ? await getReplayExperiments(workspace.workspaceId) : [];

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
            Re-run sampled traces with a candidate fix and measure cost and quality before shipping.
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
                        <Badge tone={experiment.verdict === "pass" ? "emerald" : experiment.verdict === "fail" ? "danger" : "neutral"}>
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
        <Trophy className="h-3 w-3" />
        Verdicts use a non-inferiority judge with a configurable margin. Replays never call your production tools.
      </div>
    </div>
  );
}
