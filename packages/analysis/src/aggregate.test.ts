import { describe, expect, it } from "vitest";

import { aggregateHits, rankFindings } from "./aggregate";
import type { DetectorHitWithTimestamp } from "./aggregate";

const now = Date.now();

function createHit(overrides?: Partial<DetectorHitWithTimestamp>): DetectorHitWithTimestamp {
  return {
    detectorId: "D1_LOOP",
    fingerprint: "D1|agent|search",
    severity: "medium",
    wastedCostUsd: 0.05,
    wastedTokens: 1000,
    evidenceSpanIds: ["sp_1"],
    details: { repeats: 3 },
    fixRecipe: { type: "cap_steps", agentName: "agent", maxSteps: 2 },
    traceId: "tr_1",
    projectId: "proj_1",
    timestamp: now,
    outcomeSource: "sdk",
    ...overrides,
  };
}

describe("Aggregation", () => {
  it("groups hits by detector, fingerprint, and project", () => {
    const hits: DetectorHitWithTimestamp[] = [
      createHit({ detectorId: "D1_LOOP", fingerprint: "D1|agent|search", wastedCostUsd: 0.05 }),
      createHit({ detectorId: "D1_LOOP", fingerprint: "D1|agent|search", wastedCostUsd: 0.06 }),
      createHit({ detectorId: "D2_REDUNDANT_TOOL_CALL", fingerprint: "D2|search" }),
    ];

    const findings = aggregateHits(hits, 100);

    expect(findings).toHaveLength(2);
    expect(findings[0]?.occurrences).toBe(2);
    expect(findings[0]?.wastedCostUsd).toBeCloseTo(0.11, 5);
  });

  it("calculates low confidence for <20 occurrences", () => {
    const hits: DetectorHitWithTimestamp[] = Array.from({ length: 10 }, (_, i) =>
      createHit({
        detectorId: "D1_LOOP",
        wastedCostUsd: 0.1,
        timestamp: now - i * 1000,
      }),
    );

    const findings = aggregateHits(hits, 100);

    expect(findings[0]?.occurrences).toBe(10);
    expect(findings[0]?.confidence).toBe("low");
  });

  it("calculates medium confidence for 20+ occurrences with deterministic detector", () => {
    const hits: DetectorHitWithTimestamp[] = Array.from({ length: 25 }, (_, i) =>
      createHit({
        detectorId: "D2_REDUNDANT_TOOL_CALL",
        fingerprint: "D2|search",
        wastedCostUsd: 0.05,
        timestamp: now - i * 1000,
        outcomeSource: "sdk",
      }),
    );

    const findings = aggregateHits(hits, 100);

    expect(findings[0]?.occurrences).toBe(25);
    expect(findings[0]?.confidence).toBe("medium");
  });

  it("calculates low confidence when all outcomes are inferred", () => {
    const hits: DetectorHitWithTimestamp[] = Array.from({ length: 25 }, (_, i) =>
      createHit({
        detectorId: "D2_REDUNDANT_TOOL_CALL",
        fingerprint: "D2|search",
        wastedCostUsd: 0.05,
        timestamp: now - i * 1000,
        outcomeSource: "inferred",
      }),
    );

    const findings = aggregateHits(hits, 100);

    expect(findings[0]?.confidence).toBe("low");
  });

  it("calculates medium confidence for D3 with fewer occurrences", () => {
    const hits: DetectorHitWithTimestamp[] = Array.from({ length: 15 }, (_, i) =>
      createHit({
        detectorId: "D3_UNCACHED_PREFIX",
        fingerprint: "D3|claude|abc",
        wastedCostUsd: 0.1,
        timestamp: now - i * 1000,
        outcomeSource: "sdk",
      }),
    );

    const findings = aggregateHits(hits, 100);

    expect(findings[0]?.occurrences).toBe(15);
    expect(findings[0]?.confidence).toBe("medium");
  });

  it("generates detector-specific titles", () => {
    const hits: DetectorHitWithTimestamp[] = [
      createHit({
        detectorId: "D1_LOOP",
        details: { repeats: 5 },
      }),
      createHit({
        detectorId: "D2_REDUNDANT_TOOL_CALL",
        details: { toolName: "search" },
      }),
      createHit({
        detectorId: "D3_UNCACHED_PREFIX",
        details: { estimatedPrefixTokens: 2048 },
      }),
    ];

    const findings = aggregateHits(hits, 100);

    expect(findings[2]?.title).toContain("2k tokens");
    expect(findings[1]?.title).toContain("search");
  });

  it("calculates monthly savings estimate", () => {
    const hits: DetectorHitWithTimestamp[] = [
      createHit({ wastedCostUsd: 1.0 }),
      createHit({ wastedCostUsd: 1.0 }),
      createHit({ wastedCostUsd: 1.0 }),
      createHit({ wastedCostUsd: 1.0 }),
    ];

    const findings = aggregateHits(hits, 100);

    // 4 hits with 1.0 each = 4.0 total, averaged over 4 hits * 30 = 30.0 estimated
    expect(findings[0]?.monthlySavingsEstimate).toBeCloseTo(30, 1);
  });

  it("calculates CPST delta", () => {
    const hits: DetectorHitWithTimestamp[] = [
      createHit({ wastedCostUsd: 1.0 }),
      createHit({ wastedCostUsd: 1.0 }),
    ];

    const findings = aggregateHits(hits, 50);

    // 2.0 total, averaged = 30 monthly savings, 50 monthly tasks
    // CPST delta = 30 / 50 = 0.6
    expect(findings[0]?.cpstDeltaUsd).toBeCloseTo(0.6, 1);
  });

  it("ranks findings by monthly savings", () => {
    const hits: DetectorHitWithTimestamp[] = [
      createHit({ detectorId: "D1_LOOP", fingerprint: "D1|1", wastedCostUsd: 0.1 }),
      createHit({ detectorId: "D2_REDUNDANT_TOOL_CALL", fingerprint: "D2|1", wastedCostUsd: 1.0 }),
      createHit({ detectorId: "D3_UNCACHED_PREFIX", fingerprint: "D3|1", wastedCostUsd: 0.5 }),
    ];

    const findings = aggregateHits(hits, 100);
    const ranked = rankFindings(findings);

    expect(ranked[0]?.detectorId).toBe("D2_REDUNDANT_TOOL_CALL");
    expect(ranked[1]?.detectorId).toBe("D3_UNCACHED_PREFIX");
    expect(ranked[2]?.detectorId).toBe("D1_LOOP");
  });

  it("keeps recent hits sorted by timestamp", () => {
    const hits: DetectorHitWithTimestamp[] = [
      createHit({ timestamp: now - 1000 }),
      createHit({ timestamp: now - 2000 }),
      createHit({ timestamp: now - 500 }),
    ];

    const findings = aggregateHits(hits, 100);

    expect(findings[0]?.lastOccurrence).toBe(now - 500);
    expect(findings[0]?.recentHits[0]?.timestamp).toBe(now - 500);
  });

  it("handles empty findings", () => {
    const findings = aggregateHits([], 100);
    expect(findings).toHaveLength(0);
  });
});
