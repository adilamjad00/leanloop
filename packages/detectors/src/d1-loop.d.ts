import type { DetectorHit, TraceGraph } from "@leanloop/core";
export declare const id = "D1_LOOP";
export declare const version = "1.0.0";
export interface D1Config {
    minRepeats: number;
    minWasteCostUsd: number;
}
export declare const defaultConfig: D1Config;
export declare function detect(trace: TraceGraph, config?: D1Config): DetectorHit[];
//# sourceMappingURL=d1-loop.d.ts.map