import type { DetectorHit, TraceGraph } from "@leanloop/core";
export declare const id = "D8_RETRY_STORM";
export declare const version = "1.0.0";
export interface D8Config {
    minRetries: number;
    minBackoffMs: number;
    minWasteCostUsd: number;
}
export declare const defaultConfig: D8Config;
export declare function detect(trace: TraceGraph, config?: D8Config): DetectorHit[];
//# sourceMappingURL=d8-retry.d.ts.map