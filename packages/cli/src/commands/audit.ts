import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import Table from "cli-table3";
import { Command } from "commander";

import { aggregateHits, assembleTrace, inferOutcome, rankFindings } from "@leanloop/analysis";
import type { DetectorHitWithTimestamp, Finding } from "@leanloop/analysis";
import type { TraceGraph } from "@leanloop/core";
import { runAll } from "@leanloop/detectors";

interface AuditOptions {
  format: string;
  limit: number;
}

export const auditCommand = new Command("audit")
  .description("Audit traces for waste and inefficiencies")
  .argument("<file>", "JSONL trace file to audit")
  .option("-f, --format <format>", "output format: table (default), json, md", "table")
  .option("-l, --limit <number>", "limit findings shown", "10")
  .action(async (file: string, options: { format: string; limit: string }) => {
    try {
      await runAudit(file, {
        format: options.format,
        limit: Number.parseInt(options.limit, 10) || 10,
      });
    } catch (error) {
      console.error("Audit failed:", error);
      process.exit(1);
    }
  });

async function runAudit(filePath: string, options: AuditOptions): Promise<void> {
  const startTime = Date.now();
  let traceCount = 0;
  let spanCount = 0;
  let totalCostUsd = 0;
  const allHits: DetectorHitWithTimestamp[] = [];

  console.error(`Auditing ${filePath}...`);

  // Stream read and process traces
  const rl = createInterface({
    input: createReadStream(filePath),
    crlfDelay: Number.POSITIVE_INFINITY,
  });

  for await (const line of rl) {
    if (!line.trim()) continue;

    try {
      const trace = JSON.parse(line) as TraceGraph;

      // Assemble trace
      const assembled = assembleTrace({
        traceId: trace.traceId,
        projectId: trace.projectId,
        spans: trace.spans,
        taskType: trace.taskType,
      });

      // Infer outcome
      const outcome = inferOutcome({
        trace: assembled,
        hasErrors: trace.spans.some((span) => span.status === "error"),
      });

      assembled.outcome = outcome.outcome;
      assembled.outcomeSource = outcome.source;

      // Run detectors
      const hits = runAll(assembled);

      // Add trace metadata to hits
      const hitsWithMeta: DetectorHitWithTimestamp[] = hits.map((hit) => ({
        ...hit,
        traceId: trace.traceId,
        projectId: trace.projectId,
        timestamp: trace.spans[0]?.startTime || Date.now(),
        outcomeSource: outcome.source,
      }));

      allHits.push(...hitsWithMeta);
      spanCount += trace.spans.length;
      totalCostUsd += assembled.totalCostUsd;
      traceCount++;

      if (traceCount % 50 === 0) {
        console.error(`Processed ${traceCount} traces...`);
      }
    } catch {
      console.error("Skipping an invalid trace in the input file.");
    }
  }

  // Aggregate findings
  const findings = aggregateHits(allHits, traceCount * 0.8); // assume 80% success rate
  const ranked = rankFindings(findings).slice(0, options.limit);

  const elapsed = Date.now() - startTime;

  // Output results
  outputResults(ranked, {
    traceCount,
    spanCount,
    totalCostUsd,
    elapsed,
    format: options.format,
  });
}

function outputResults(
  findings: Finding[],
  meta: {
    traceCount: number;
    spanCount: number;
    totalCostUsd: number;
    elapsed: number;
    format: string;
  },
): void {
  if (meta.format === "json") {
    console.log(
      JSON.stringify(
        {
          meta: {
            traceCount: meta.traceCount,
            spanCount: meta.spanCount,
            totalCostUsd: meta.totalCostUsd.toFixed(2),
            elapsed: `${meta.elapsed}ms`,
          },
          findings: findings.map((f) => ({
            detector: f.detectorId,
            title: f.title,
            severity: f.severity,
            occurrences: f.occurrences,
            monthlySavings: `$${f.monthlySavingsEstimate.toFixed(2)}`,
            cpstDelta: `$${f.cpstDeltaUsd.toFixed(2)}`,
            confidence: f.confidence,
          })),
        },
        null,
        2,
      ),
    );
  } else if (meta.format === "md") {
    console.log("# LeanLoop Audit Report");
    console.log(
      `\n**Audit Summary**: ${meta.traceCount} traces, ${meta.spanCount} spans, $${meta.totalCostUsd.toFixed(2)} total cost`,
    );
    console.log(`**Time**: ${meta.elapsed}ms\n`);

    console.log("## Top Findings\n");
    for (const finding of findings) {
      console.log(`### ${finding.title}`);
      console.log(`- **Detector**: ${finding.detectorId}`);
      console.log(`- **Severity**: ${finding.severity}`);
      console.log(`- **Occurrences**: ${finding.occurrences}`);
      console.log(`- **Est. Monthly Savings**: $${finding.monthlySavingsEstimate.toFixed(2)}`);
      console.log(`- **CPST Delta**: $${finding.cpstDeltaUsd.toFixed(2)}`);
      console.log(`- **Confidence**: ${finding.confidence}\n`);
    }
  } else {
    // Table format
    console.log(
      `\nAudit Summary: ${meta.traceCount} traces, ${meta.spanCount} spans, $${meta.totalCostUsd.toFixed(2)} total cost (${meta.elapsed}ms)\n`,
    );

    const table = new Table({
      head: ["Finding", "Severity", "Count", "Est. Monthly Savings", "CPST Delta", "Confidence"],
      wordWrap: true,
      colWidths: [40, 12, 8, 18, 12, 12],
    });

    for (const finding of findings) {
      table.push([
        finding.title,
        finding.severity,
        finding.occurrences.toString(),
        `$${finding.monthlySavingsEstimate.toFixed(2)}`,
        `$${finding.cpstDeltaUsd.toFixed(2)}`,
        finding.confidence,
      ]);
    }

    console.log(table.toString());
    console.log("");
  }
}
