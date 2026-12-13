import { getFindings, getOverview, getWorkspaceContext } from "@/lib/data";
import { detectorLabel, formatNumber, formatUsd } from "@/lib/format";
import { renderWasteReportPdf } from "@leanloop/analysis";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const workspace = await getWorkspaceContext();
  if (!workspace) {
    return new Response("No workspace configured.\n", {
      status: 401,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const [overview, findings] = await Promise.all([
    getOverview(workspace.workspaceId),
    getFindings(workspace.workspaceId),
  ]);

  const open = findings.filter((f) => f.status === "open" || f.status === "accepted");
  const recoverable = open.reduce((acc, f) => acc + f.estMonthlySavingsUsd, 0);
  const recoverableShare = Math.min(
    100,
    (recoverable / Math.max(overview.kpis.spend30d, 0.01)) * 100,
  );
  const generatedAt = new Date().toISOString();
  const format = new URL(request.url).searchParams.get("format") ?? "md";

  const byDetector = new Map<string, { count: number; savings: number; occurrences: number }>();
  for (const finding of open) {
    const entry = byDetector.get(finding.detectorId) ?? { count: 0, savings: 0, occurrences: 0 };
    entry.count += 1;
    entry.savings += finding.estMonthlySavingsUsd;
    entry.occurrences += finding.occurrences30d;
    byDetector.set(finding.detectorId, entry);
  }

  const lines: string[] = [];
  lines.push(`# Waste report — ${workspace.workspaceName}`);
  lines.push("");
  lines.push(`Generated ${generatedAt} · LeanLoop`);
  lines.push("");
  lines.push("## Executive summary");
  lines.push("");
  lines.push(`- Runs analysed (30 days): ${formatNumber(overview.counts.traces30d)}`);
  lines.push(`- Spans analysed: ${formatNumber(overview.counts.spans30d)}`);
  lines.push(`- 30-day spend: ${formatUsd(overview.kpis.spend30d, { decimals: 2 })}`);
  lines.push(
    `- Cost per successful task: ${formatUsd(overview.kpis.cpst, { decimals: 4 })} (${overview.kpis.cpstDelta >= 0 ? "+" : ""}${overview.kpis.cpstDelta.toFixed(1)}% vs previous week)`,
  );
  lines.push(`- Task success rate: ${overview.kpis.successRate.toFixed(1)}%`);
  lines.push(`- Open findings: ${open.length}`);
  lines.push(
    `- Recoverable spend: ${formatUsd(recoverable, { decimals: 2 })}/month (${recoverableShare.toFixed(1)}% of current spend)`,
  );
  lines.push("");
  lines.push("## Findings by category");
  lines.push("");
  lines.push("| Detector | Findings | Occurrences | Recoverable / mo |");
  lines.push("| --- | --- | --- | --- |");
  for (const [detectorId, entry] of [...byDetector.entries()].sort(
    (a, b) => b[1].savings - a[1].savings,
  )) {
    lines.push(
      `| ${detectorLabel(detectorId)} | ${entry.count} | ${formatNumber(entry.occurrences)} | ${formatUsd(entry.savings, { decimals: 2 })} |`,
    );
  }
  lines.push("");
  lines.push("## Open findings");
  lines.push("");
  for (const finding of [...open].sort((a, b) => b.estMonthlySavingsUsd - a.estMonthlySavingsUsd)) {
    lines.push(`### ${finding.title}`);
    lines.push("");
    lines.push(`- Detector: \`${finding.detectorId}\``);
    lines.push(`- Status: ${finding.status} · confidence: ${finding.confidence}`);
    lines.push(`- Occurrences (30d): ${formatNumber(finding.occurrences30d)}`);
    lines.push(
      `- Estimated savings: ${formatUsd(finding.estMonthlySavingsUsd, { decimals: 2 })}/mo`,
    );
    if (finding.taskTypes.length > 0) {
      lines.push(`- Task types: ${finding.taskTypes.join(", ")}`);
    }
    if (finding.explanationMd) {
      lines.push("");
      lines.push(finding.explanationMd);
    }
    lines.push("");
  }
  lines.push("## Cost centres");
  lines.push("");
  lines.push("| Task type | Runs | Success rate | Avg cost | Total cost |");
  lines.push("| --- | --- | --- | --- | --- |");
  for (const task of overview.tasks) {
    lines.push(
      `| ${task.taskType} | ${formatNumber(task.traces)} | ${task.successRate.toFixed(1)}% | ${formatUsd(task.avgCost, { decimals: 4 })} | ${formatUsd(task.totalCost, { decimals: 2 })} |`,
    );
  }
  lines.push("");
  lines.push("---");
  lines.push("");
  lines.push(
    "Savings are estimates derived from trace-level evidence and provider-reported usage. Verify against your own billing before committing to a roadmap.",
  );

  if (format === "pdf") {
    const pdf = renderWasteReportPdf({
      title: `Waste report — ${workspace.workspaceName}`,
      workspaceName: workspace.workspaceName,
      generatedAt,
      summary: [
        { label: "Runs analysed (30 days)", value: formatNumber(overview.counts.traces30d) },
        { label: "Spans analysed", value: formatNumber(overview.counts.spans30d) },
        { label: "30-day spend", value: formatUsd(overview.kpis.spend30d, { decimals: 2 }) },
        {
          label: "Cost per successful task",
          value: `${formatUsd(overview.kpis.cpst, { decimals: 4 })} (${overview.kpis.cpstDelta >= 0 ? "+" : ""}${overview.kpis.cpstDelta.toFixed(1)}% vs previous week)`,
        },
        { label: "Task success rate", value: `${overview.kpis.successRate.toFixed(1)}%` },
        { label: "Open findings", value: String(open.length) },
        {
          label: "Recoverable spend",
          value: `${formatUsd(recoverable, { decimals: 2 })}/month (${recoverableShare.toFixed(1)}% of current spend)`,
        },
      ],
      sections: [
        {
          heading: "Findings by category",
          lines: [...byDetector.entries()]
            .sort((a, b) => b[1].savings - a[1].savings)
            .map(
              ([detectorId, entry]) =>
                `${detectorLabel(detectorId)}: ${entry.count} finding(s), ${formatNumber(entry.occurrences)} occurrences, ${formatUsd(entry.savings, { decimals: 2 })}/mo`,
            ),
        },
        {
          heading: "Open findings",
          lines: [...open]
            .sort((a, b) => b.estMonthlySavingsUsd - a.estMonthlySavingsUsd)
            .flatMap((finding) => [
              finding.title,
              `  ${finding.detectorId} · ${finding.status} · ${finding.confidence} confidence · ${formatNumber(finding.occurrences30d)} occurrences · ${formatUsd(finding.estMonthlySavingsUsd, { decimals: 2 })}/mo`,
              ...(finding.explanationMd ? [`  ${finding.explanationMd}`] : []),
              "",
            ]),
        },
        {
          heading: "Cost centres",
          lines: overview.tasks.map(
            (task) =>
              `${task.taskType}: ${formatNumber(task.traces)} runs, ${task.successRate.toFixed(1)}% success, ${formatUsd(task.avgCost, { decimals: 4 })} avg, ${formatUsd(task.totalCost, { decimals: 2 })} total`,
          ),
        },
      ],
      footer:
        "Savings are estimates derived from trace-level evidence and provider-reported usage. Verify against your own billing before committing to a roadmap.",
    });
    return new Response(new Uint8Array(pdf).buffer, {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="leanloop-waste-report-${generatedAt.slice(0, 10)}.pdf"`,
        "cache-control": "no-store",
      },
    });
  }

  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "content-disposition": `attachment; filename="leanloop-waste-report-${generatedAt.slice(0, 10)}.md"`,
      "cache-control": "no-store",
    },
  });
}
