import type { DetectorHit, TraceGraph } from "@leanloop/core";
export declare const id = "D7_UNUSED_TOOL_DEFS";
export declare const version = "1.0.0";
export interface D7Config {
    minWasteCostUsd: number;
    inputPricePerMToken: number;
}
export declare const defaultConfig: D7Config;
export declare function detect(trace: TraceGraph, config?: D7Config): DetectorHit[];
//# sourceMappingURL=d7-unused-tools.d.ts.map