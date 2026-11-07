import type { DetectorHit, TraceGraph } from "@leanloop/core";
export declare const id = "D3_UNCACHED_PREFIX";
export declare const version = "1.0.0";
export interface D3Config {
    minPrefixTokens: number;
    cacheReadThreshold: number;
    minWasteCostUsd: number;
    inputPricePerMToken: number;
    cacheReadPricePerMToken: number;
}
export declare const defaultConfig: D3Config;
export declare function detect(trace: TraceGraph, config?: D3Config): DetectorHit[];
//# sourceMappingURL=d3-uncached.d.ts.map