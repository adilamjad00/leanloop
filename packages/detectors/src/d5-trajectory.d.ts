import type { DetectorHit, TraceGraph } from "@leanloop/core";
export declare const id = "D5_TRAJECTORY_BLOAT";
export declare const version = "1.0.0";
export interface D5Config {
    minLlmSteps: number;
    minSlopeTokens: number;
    maxFinalInputTokens: number;
    summarizeAfterStep: number;
    summaryTargetTokens: number;
    minWasteCostUsd: number;
    inputPricePerMToken: number;
}
export declare const defaultConfig: D5Config;
export declare function detect(trace: TraceGraph, config?: D5Config): DetectorHit[];
//# sourceMappingURL=d5-trajectory.d.ts.map