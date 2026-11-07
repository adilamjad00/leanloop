import type { DetectorHit, TraceGraph } from "@leanloop/core";
export declare const id = "D6_OVERSIZED_TOOL_RESULT";
export declare const version = "1.0.0";
export interface D6Config {
    maxResultTokens: number;
    outputRatioThreshold: number;
    minWasteCostUsd: number;
    inputPricePerMToken: number;
}
export declare const defaultConfig: D6Config;
export declare function detect(trace: TraceGraph, config?: D6Config): DetectorHit[];
//# sourceMappingURL=d6-oversized-tool.d.ts.map