import { Badge, Card, EmptyState } from "@/components/ui";
import { getReplayExperiment, getWorkspaceContext } from "@/lib/data";
import { formatRelative, formatUsd } from "@/lib/format";
import { getReplayPatch } from "@/lib/replay-patch";
import { ArrowLeft, FlaskConical } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ReplayExperimentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const workspace = await getWorkspaceContext();
  const { id } = await params;
  const detail = workspace ? await getReplayExperiment(workspace.workspaceId, id) : null;

  if (!detail) {
    return (
      <div className="space-y-5">
        <Link
          href="/dashboard/replay"
          className="inline-flex items-center gap-1.5 text-[11.5px] text-subtle hover:text-muted-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Replay lab
        </Link>
        <Card className="p-8">
          <EmptyState
            icon={<FlaskConical className="h-7 w-7" />}
            title="Experiment not found"
            description="This replay experiment does not exist in the selected workspace."
            action={
              <Link href="/dashboard/replay" className="btn-primary">
                Back to replay lab
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const { experiment, pairs } = detail;
  const canExport = getReplayPatch(detail) !== null;
  const recipe = experiment.fixRecipe as { summary?: string; steps?: string[] } | null;
  const savings =
    Number(experiment.originalCostUsd ?? 0) - Number(experiment.candidateCostUsd ?? 0);

  return (
    <div className="space-y-5">
      <Link
        href="/dashboard/replay"
        className="inline-flex items-center gap-1.5 text-[11.5px] text-subtle hover:text-muted-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Replay lab
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="section-label">Replay experiment</p>
          <h1 className="display-lg mt-1.5">{experiment.judgeModel}</h1>
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">
            {experiment.sampleSize} samples · created {formatRelative(experiment.createdAt)} ·
            budget {formatUsd(Number(experiment.budgetUsd ?? 0), { decimals: 2 })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canExport && (
            <Link href={`/dashboard/replay/${experiment.id}/export`} className="btn">
              Download patch
            </Link>
          )}
          <Badge tone={experiment.status === "completed" ? "emerald" : "amber"}>
            {experiment.status}
          </Badge>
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
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-[10.5px] uppercase tracking-[0.1em] text-subtle">Original cost</p>
          <p className="mt-2 text-[21px] font-semibold tabular-nums text-foreground">
            {formatUsd(Number(experiment.originalCostUsd ?? 0), { decimals: 4 })}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10.5px] uppercase tracking-[0.1em] text-subtle">Candidate cost</p>
          <p className="mt-2 text-[21px] font-semibold tabular-nums text-foreground">
            {formatUsd(Number(experiment.candidateCostUsd ?? 0), { decimals: 4 })}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10.5px] uppercase tracking-[0.1em] text-subtle">Delta</p>
          <p
            className={`mt-2 text-[21px] font-semibold tabular-nums ${savings >= 0 ? "text-emerald" : "text-danger"}`}
          >
            {savings >= 0 ? "+" : "−"}
            {formatUsd(Math.abs(savings), { decimals: 4 })}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10.5px] uppercase tracking-[0.1em] text-subtle">Win / tie / loss</p>
          <p className="mt-2 text-[21px] font-semibold tabular-nums text-foreground">
            {experiment.win} / {experiment.tie} / {experiment.loss}
          </p>
        </Card>
      </div>

      {(experiment.status === "queued" || experiment.status === "running") && (
        <p className="text-sm text-muted-foreground">
          Refresh to see the result when the worker finishes.
        </p>
      )}
      {experiment.status === "aborted_budget" && (
        <p className="text-sm text-amber">
          The estimated maximum cost exceeded the budget before any model calls were made.
        </p>
      )}
      {experiment.status === "failed" && (
        <p className="text-sm text-amber">
          The comparison failed. Check the provider configuration before trying again.
        </p>
      )}

      <Card className="p-5">
        <h2 className="text-[14px] font-semibold text-foreground">Fix recipe under test</h2>
        <p className="mt-2 text-[12.5px] text-muted-foreground">
          {recipe?.summary ?? "No summary recorded for this recipe."}
        </p>
        {recipe?.steps && recipe.steps.length > 0 && (
          <ol className="mt-3 space-y-2">
            {recipe.steps.map((step, index) => (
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
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-line/70 px-5 py-4">
          <h2 className="text-[14px] font-semibold text-foreground">Sampled pairs</h2>
          <p className="mt-0.5 text-[11.5px] text-subtle">
            {pairs.length} of {experiment.sampleSize} samples recorded
          </p>
        </div>
        {pairs.length === 0 ? (
          <p className="px-5 py-10 text-center text-[12.5px] text-subtle">
            No sampled pairs were stored for this experiment.
          </p>
        ) : (
          <div className="divide-y divide-line/50">
            {pairs.map((pair) => (
              <div
                key={pair.id}
                className="flex flex-wrap items-center gap-3 px-5 py-3 text-[12px]"
              >
                <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">
                  {pair.traceId} / {pair.spanId}
                </code>
                <span className="text-subtle">
                  {formatUsd(Number(pair.originalCostUsd ?? 0), { decimals: 4 })} →{" "}
                  {formatUsd(Number(pair.candidateCostUsd ?? 0), { decimals: 4 })}
                </span>
                {pair.judgeResult && <Badge>{pair.judgeResult}</Badge>}
                {pair.judgeReason && (
                  <p className="basis-full text-muted-foreground">{pair.judgeReason}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
