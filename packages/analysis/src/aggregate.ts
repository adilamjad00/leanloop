import type { DetectorHit } from "@leanloop/core";

export interface DetectorHitWithTimestamp extends DetectorHit {
  traceId: string;
  projectId: string;
  timestamp: number;
  outcomeSource: "sdk" | "event" | "rule" | "inferred" | null;
}

export interface Finding {
  projectId: string;
  detectorId: string;
  fingerprint: string;
  title: string;
  severity: "low" | "medium" | "high";
  occurrences: number;
  wastedCostUsd: number;
  monthlySavingsEstimate: number;
  cpstDeltaUsd: number;
  confidence: "low" | "medium" | "high";
  recentHits: DetectorHitWithTimestamp[];
  lastOccurrence: number;
}

const DETERMINISTIC_DETECTORS = new Set([
  "D2_REDUNDANT_TOOL_CALL",
  "D3_UNCACHED_PREFIX",
  "D7_UNUSED_TOOL_DEFS",
  "D8_RETRY_STORM",
]);

const DETECTOR_TITLES: Record<string, string> = {
  D1_LOOP: "Agent stuck in loop",
  D2_REDUNDANT_TOOL_CALL: "Redundant tool calls",
  D3_UNCACHED_PREFIX: "Repeated prompt prefix without caching",
  D4_OVERSIZED_MODEL: "Expensive model on simple step",
  D5_TRAJECTORY_BLOAT: "Agent history growing too large",
  D6_OVERSIZED_TOOL_RESULT: "Tool result flooding context",
  D7_UNUSED_TOOL_DEFS: "Unused tool definitions sent",
  D8_RETRY_STORM: "Retry storm on errors",
};

export function aggregateHits(
  hits: DetectorHitWithTimestamp[],
  monthlySuccessfulTasks: number,
): Finding[] {
  // Group hits by (projectId, detectorId, fingerprint)
  const groups = new Map<string, DetectorHitWithTimestamp[]>();

  for (const hit of hits) {
    const key = `${hit.projectId}|${hit.detectorId}|${hit.fingerprint}`;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)?.push(hit);
  }

  // Convert groups to findings
  const findings: Finding[] = [];

  for (const [key, groupHits] of groups) {
    const parts = key.split("|");
    const projectId = parts[0] ?? "";
    const detectorId = parts[1] ?? "";
    const fingerprint = parts[2] ?? "";
    const occurrences = groupHits.length;

    // Sort by timestamp
    groupHits.sort((a, b) => b.timestamp - a.timestamp);

    const lastOccurrence = groupHits[0]?.timestamp || Date.now();
    const title = generateTitle(detectorId, groupHits[0]);

    // Calculate waste
    const wastedCostUsd = groupHits.reduce((sum, h) => sum + h.wastedCostUsd, 0);

    // Estimate monthly savings (assuming hits represent 7-day window)
    const monthlySavingsEstimate = (wastedCostUsd / groupHits.length) * 30;

    // Calculate CPST delta
    const cpstDeltaUsd = calculateCpstDelta(monthlySavingsEstimate, monthlySuccessfulTasks);

    // Determine confidence
    const confidence = calculateConfidence(detectorId, occurrences, groupHits);

    findings.push({
      projectId,
      detectorId,
      fingerprint,
      title,
      severity: groupHits[0]?.severity || "medium",
      occurrences,
      wastedCostUsd,
      monthlySavingsEstimate,
      cpstDeltaUsd,
      confidence,
      recentHits: groupHits.slice(0, 10),
      lastOccurrence,
    });
  }

  // Sort by monthly savings (highest first)
  findings.sort((a, b) => b.monthlySavingsEstimate - a.monthlySavingsEstimate);

  return findings;
}

function generateTitle(detectorId: string, hit?: DetectorHitWithTimestamp): string {
  const baseTitle = DETECTOR_TITLES[detectorId] || detectorId;

  if (!hit?.details) {
    return baseTitle;
  }

  // Add detail-specific info
  const details = hit.details as Record<string, unknown>;

  if (detectorId === "D1_LOOP" && details.repeats) {
    return `${baseTitle} (${details.repeats} repeats)`;
  }

  if (detectorId === "D2_REDUNDANT_TOOL_CALL" && details.toolName) {
    return `${baseTitle} (${details.toolName})`;
  }

  if (detectorId === "D3_UNCACHED_PREFIX" && details.estimatedPrefixTokens) {
    const tokens = (details.estimatedPrefixTokens as number) / 1000;
    return `${baseTitle} (${tokens.toFixed(0)}k tokens)`;
  }

  if (detectorId === "D4_OVERSIZED_MODEL" && details.suggestedModel) {
    return `${baseTitle} (try ${details.suggestedModel})`;
  }

  return baseTitle;
}

function calculateConfidence(
  detectorId: string,
  occurrences: number,
  hits: DetectorHitWithTimestamp[],
): "low" | "medium" | "high" {
  // High confidence requires:
  // - 20+ occurrences AND deterministic detector AND either passing replay or D3 with exact pricing
  // For MVP without replay/pricing info, use simplified rules

  const isDeterministic = DETERMINISTIC_DETECTORS.has(detectorId);
  const hasInferredOutcomes = hits.some((h) => h.outcomeSource === "inferred");

  // D3 always gets medium (it's deterministic and easy to verify)
  if (detectorId === "D3_UNCACHED_PREFIX" && !hasInferredOutcomes) {
    return "medium";
  }

  // Low confidence conditions
  if (occurrences < 20 || hasInferredOutcomes) {
    return "low";
  }

  // Medium confidence conditions
  if (isDeterministic) {
    return "medium";
  }

  return "low";
}

function calculateCpstDelta(monthlySavingsUsd: number, monthlySuccessfulTasks: number): number {
  if (monthlySuccessfulTasks === 0 || monthlySavingsUsd === 0) {
    return 0;
  }

  return monthlySavingsUsd / monthlySuccessfulTasks;
}

export function rankFindings(findings: Finding[]): Finding[] {
  // Sort by monthlySavingsEstimate descending, then by confidence
  const confidenceRank = { high: 3, medium: 2, low: 1 };

  return findings.sort((a, b) => {
    if (Math.abs(a.monthlySavingsEstimate - b.monthlySavingsEstimate) > 0.01) {
      return b.monthlySavingsEstimate - a.monthlySavingsEstimate;
    }

    return confidenceRank[b.confidence] - confidenceRank[a.confidence];
  });
}
