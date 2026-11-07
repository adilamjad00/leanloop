import type { DetectorHit, TraceGraph } from "@leanloop/core";
export interface DetectorEntry {
    id: string;
    version: string;
    name: string;
    detect: (trace: TraceGraph, config?: any) => DetectorHit[];
    defaultConfig: unknown;
    enabled: boolean;
}
export interface RegistryConfig {
    enabled: Set<string>;
    configs: Record<string, unknown>;
}
export declare function listDetectors(): DetectorEntry[];
export declare function getDetector(id: string): DetectorEntry | undefined;
export declare function enableDetector(id: string, enabled: boolean): void;
export declare function runAll(trace: TraceGraph, config?: Partial<RegistryConfig>): DetectorHit[];
export declare function runDetector(detectorId: string, trace: TraceGraph, config?: unknown): DetectorHit[];
declare const _default: {
    listDetectors: typeof listDetectors;
    getDetector: typeof getDetector;
    enableDetector: typeof enableDetector;
    runAll: typeof runAll;
    runDetector: typeof runDetector;
};
export default _default;
//# sourceMappingURL=registry.d.ts.map