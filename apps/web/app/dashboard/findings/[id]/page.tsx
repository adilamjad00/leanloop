import { Badge, Card, EmptyState } from "@/components/ui";
import { getFindingDetail, getWorkspaceContext } from "@/lib/data";
import { detectorLabel, formatNumber, formatRelative, formatUsd } from "@/lib/format";
import { ArrowLeft, CircleDollarSign, FileText, ShieldCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

function statusTone(status: string): "emerald" | "amber" | "neutral" | "brand" | "danger" {
  if (status === "fixed" || status === "verified") return "emerald";
  if (status === "accepted") return "amber";
  if (status === "dismissed") return "neutral";
  if (status === "open") return "brand";
  return "danger";
}

function recipeText(recipe: unknown): { summary: string; steps: string[] } {
  if (!recipe || typeof recipe !== "object") {
    return { summary: "No fix recipe recorded.", steps: [] };
  }
  const record = recipe as Record<string, unknown>;
  if (record.summary || record.steps) {
    return {
      summary: typeof record.summary === "string" ? record.summary : "Fix recipe",
      steps: Array.isArray(record.steps)
        ? record.steps.filter((step): step is string => typeof step === "string")
        : [],
    };
  }
  return {
    summary: `Recipe type: ${typeof record.type === "string" ? record.type : "custom"}`,
    steps: Object.entries(record)
      .filter(([key]) => key !== "type")
      .map(([key, value]) => `${key}: ${String(value)}`),
  };
}

export default async function FindingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const workspace = await getWorkspaceContext();
  const { id } = await params;
  const detail = workspace ? await getFindingDetail(workspace.workspaceId, id) : null;

  if (!workspace) {
    return (
      <Card className="p-8">
        <EmptyState
          icon={<TriangleAlert className="h-7 w-7" />}
          title="No workspace yet"
          description="Sign in to a workspace to inspect findings."
        />
      </Card>
    );
  }
  if (!detail) notFound();

  const { finding, hits, traces } = detail;
  const recipe = recipeText(finding.fixRecipe);
  const evidence = [...new Set(hits.flatMap((hit) => hit.evidenceSpanIds))];

  return (
    <div className="space-y-5">
      <Link
        href="/dashboard/findings"
        className="inline-flex items-center gap-1.5 text-[11.5px] text-subtle hover:text-muted-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All findings
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="section-label">{detectorLabel(finding.detectorId)}</p>
            <Badge tone={statusTone(finding.status)}>{finding.status}</Badge>
            <Badge tone={finding.confidence === "high" ? "emerald" : "neutral"}>
              {finding.confidence} confidence
            </Badge>
          </div>
          <h1 className="mt-2 max-w-2xl text-[22px] font-semibold leading-tight text-foreground">
            {finding.title}
          </h1>
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">
            {formatNumber(finding.occurrences30d)} occurrences in 30 days · first seen{" "}
            {formatRelative(finding.firstSeenAt)} · last seen {formatRelative(finding.lastSeenAt)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[26px] font-semibold leading-none tabular-nums text-emerald">
            {formatUsd(finding.estMonthlySavingsUsd, { decimals: 2 })}
            <span className="text-[12px] font-normal text-subtle">/mo</span>
          </p>
          <p className="text-[10.5px] text-subtle">estimated savings</p>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <DataPoint
          icon={<CircleDollarSign className="h-3.5 w-3.5" />}
          label="Wasted cost (7d)"
          value={formatUsd(finding.wastedCost7dUsd, { decimals: 4 })}
        />
        <DataPoint
          icon={<ShieldCheck className="h-3.5 w-3.5" />}
          label="CPST delta"
          value={
            finding.cpstDeltaUsd === null ? "—" : formatUsd(finding.cpstDeltaUsd, { decimals: 4 })
          }
        />
        <DataPoint
          icon={<FileText className="h-3.5 w-3.5" />}
          label="Verified savings"
          value={
            finding.verifiedSavingsUsd === null
              ? "—"
              : formatUsd(finding.verifiedSavingsUsd, { decimals: 2 })
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[14px] font-semibold text-foreground">What happened</h2>
          <p className="mt-1 text-[11.5px] text-subtle">
            Plain-text explanation. Payload content is never rendered as HTML.
          </p>
          <p className="mt-3 whitespace-pre-wrap text-[12.5px] leading-relaxed text-muted-foreground">
            {finding.explanationMd ?? "No explanation has been generated for this finding yet."}
          </p>
          {finding.impactMethod && (
            <p className="mt-3 rounded-md border border-line/70 bg-surface px-3 py-2 font-mono text-[11px] text-subtle">
              {finding.impactMethod}
            </p>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-[14px] font-semibold text-foreground">Fix recipe</h2>
          <p className="mt-1 text-[11.5px] text-subtle">{recipe.summary}</p>
          {recipe.steps.length > 0 ? (
            <ol className="mt-3 space-y-2">
              {recipe.steps.map((step, index) => (
                <li
                  key={`${index}-${step}`}
                  className="flex gap-2 text-[12px] leading-relaxed text-muted-foreground"
                >
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-elevated text-[9.5px] font-semibold text-brand-200">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-[12.5px] text-muted-foreground">
              Open the source trace and apply the recommended change.
            </p>
          )}
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-line/70 px-5 py-3.5">
          <h2 className="text-[14px] font-semibold text-foreground">Evidence</h2>
          <p className="mt-0.5 text-[11.5px] text-subtle">
            {hits.length} detector hit(s) · {evidence.length} evidence span(s)
          </p>
        </div>
        {hits.length === 0 ? (
          <p className="px-5 py-8 text-center text-[12px] text-subtle">
            No recent hits recorded for this finding.
          </p>
        ) : (
          <div className="divide-y divide-line/50">
            {hits.map((hit) => (
              <div key={hit.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3">
                <Badge tone={hit.severity === "high" ? "danger" : "neutral"}>{hit.severity}</Badge>
                <Link
                  href={`/dashboard/traces/${encodeURIComponent(hit.traceId)}`}
                  className="font-mono text-[11px] text-cyan hover:underline"
                >
                  {hit.traceId}
                </Link>
                <span className="text-[11px] text-subtle">
                  {formatNumber(hit.wastedTokens)} wasted tokens
                </span>
                <span className="text-[11px] text-subtle">
                  {hit.evidenceSpanIds.length} evidence span(s)
                </span>
                <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">
                  {formatUsd(hit.wastedCostUsd, { decimals: 4 })} · {formatRelative(hit.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="text-[14px] font-semibold text-foreground">Sample traces</h2>
        <div className="mt-3 space-y-2">
          {traces.length === 0 ? (
            <p className="text-[12px] text-subtle">
              No sample traces were stored for this finding.
            </p>
          ) : (
            traces.map((trace) => (
              <Link
                key={trace.traceId}
                href={`/dashboard/traces/${encodeURIComponent(trace.traceId)}`}
                className="flex flex-wrap items-center gap-3 rounded-lg border border-line/60 bg-surface/60 px-3 py-2.5 hover:border-line"
              >
                <span className="font-mono text-[11px] text-foreground">{trace.traceId}</span>
                <span className="text-[11px] text-subtle">{trace.taskType ?? "unclassified"}</span>
                <Badge tone={trace.outcome === "success" ? "emerald" : "neutral"}>
                  {trace.outcome ?? "unknown"}
                </Badge>
                <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">
                  {formatUsd(trace.totalCostUsd, { decimals: 4 })}
                </span>
              </Link>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

function DataPoint({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.1em] text-subtle">
        {icon} {label}
      </div>
      <p className="mt-2 text-[21px] font-semibold leading-none tabular-nums text-foreground">
        {value}
      </p>
    </Card>
  );
}
