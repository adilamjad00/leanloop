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
export declare function aggregateHits(hits: DetectorHitWithTimestamp[], monthlySuccessfulTasks: number): Finding[];
export declare function rankFindings(findings: Finding[]): Finding[];
//# sourceMappingURL=aggregate.d.ts.map