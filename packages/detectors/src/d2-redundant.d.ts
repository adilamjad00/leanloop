import type { DetectorHit, TraceGraph } from "@leanloop/core";
export declare const id = "D2_REDUNDANT_TOOL_CALL";
export declare const version = "1.0.0";
export interface D2Config {
    mutatingTools: string[];
    minWasteCostUsd: number;
}
export declare const defaultConfig: D2Config;
export declare function detect(trace: TraceGraph, config?: D2Config): DetectorHit[];
//# sourceMappingURL=d2-redundant.d.ts.map