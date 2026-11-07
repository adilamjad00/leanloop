import type { DetectorHit, TraceGraph } from "@leanloop/core";
export declare const id = "D4_OVERSIZED_MODEL";
export declare const version = "1.0.0";
export interface D4Config {
    maxOutputTokens: number;
    maxInputTokens: number;
    maxToolArgs: number;
    minWasteCostUsd: number;
}
export declare const defaultConfig: D4Config;
export declare function detect(trace: TraceGraph, config?: D4Config): DetectorHit[];
//# sourceMappingURL=d4-oversized.d.ts.map