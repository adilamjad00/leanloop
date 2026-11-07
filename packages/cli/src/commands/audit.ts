import { createReadStream } from "fs";
import { createInterface } from "readline";
import { Command } from "commander";
// biome-ignore lint/suspicious/noImplicitAnyLet: cli-table3 has no types
import Table from "cli-table3";

import { aggregateHits, rankFindings } from "@leanloop/analysis";
import { assembleTrace, inferOutcome } from "@leanloop/analysis";
import { runAll } from "@leanloop/detectors";
import type { DetectorHitWithTimestamp, Finding } from "@leanloop/analysis";
import type { TraceGraph } from "@leanloop/core";

interface AuditOptions {
  format?: "table" | "json" | "md";
  limit?: number;
}

export const auditCommand = new Command("audit")
  .description("Audit traces for waste and inefficiencies")
  .argument("<file>", "JSONL trace file to audit")
  .option("-f, --format <format>", "output format: table (default), json, md", "table")
  .option("-l, --limit <number>", "limit findings shown", "10")
  .action(async (file: string, options: AuditOptions) => {
    try {
      await runAudit(file, {
        format: (options.format as "table" | "json" | "md") || "table",
        limit: parseInt(options.limit as string) || 10,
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
  let allHits: DetectorHitWithTimestamp[] = [];

  console.error(`Auditing ${filePath}...`);

  // Stream read and process traces
  const rl = createInterface({
    input: createReadStream(filePath),
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    if (!line.trim()) continue;

    try {
      const trace = JSON.parse(line) as TraceGraph;

      // Assemble trace
      const assembled = assembleTrace({
        spans: trace.spans,
        taskType: trace.taskType,
      });

      // Infer outcome
      const outcome = inferOutcome({
        trace: assembled,
        hits: [],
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
    } catch (e) {
      console.error(`Error processing line: ${line.substring(0, 100)}...`);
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
  meta: { traceCount: number; spanCount: number; totalCostUsd: number; elapsed: number; format: string },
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
      head: [
        "Finding",
        "Severity",
        "Count",
        "Est. Monthly Savings",
        "CPST Delta",
        "Confidence",
      ],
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
