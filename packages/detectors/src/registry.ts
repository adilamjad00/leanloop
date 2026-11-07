import type { DetectorHit, TraceGraph } from "@leanloop/core";
import * as d1 from "./d1-loop";
import * as d2 from "./d2-redundant";
import * as d3 from "./d3-uncached";
import * as d4 from "./d4-oversized";
import * as d5 from "./d5-trajectory";
import * as d6 from "./d6-oversized-tool";
import * as d7 from "./d7-unused-tools";
import * as d8 from "./d8-retry";

export interface DetectorEntry {
  id: string;
  version: string;
  name: string;
  // biome-ignore lint/suspicious/noExplicitAny: config is dynamically typed per detector
  detect: (trace: TraceGraph, config?: any) => DetectorHit[];
  defaultConfig: unknown;
  enabled: boolean;
}

export interface RegistryConfig {
  enabled: Set<string>;
  configs: Record<string, unknown>;
}

const detectors: DetectorEntry[] = [
  {
    id: d1.id,
    version: d1.version,
    name: "D1: Loop Detection",
    detect: d1.detect,
    defaultConfig: d1.defaultConfig,
    enabled: true,
  },
  {
    id: d2.id,
    version: d2.version,
    name: "D2: Redundant Tool Calls",
    detect: d2.detect,
    defaultConfig: d2.defaultConfig,
    enabled: true,
  },
  {
    id: d3.id,
    version: d3.version,
    name: "D3: Uncached Prefix",
    detect: d3.detect,
    defaultConfig: d3.defaultConfig,
    enabled: true,
  },
  {
    id: d4.id,
    version: d4.version,
    name: "D4: Oversized Model",
    detect: d4.detect,
    defaultConfig: d4.defaultConfig,
    enabled: true,
  },
  {
    id: d5.id,
    version: d5.version,
    name: "D5: Trajectory Bloat",
    detect: d5.detect,
    defaultConfig: d5.defaultConfig,
    enabled: true,
  },
  {
    id: d6.id,
    version: d6.version,
    name: "D6: Oversized Tool Result",
    detect: d6.detect,
    defaultConfig: d6.defaultConfig,
    enabled: true,
  },
  {
    id: d7.id,
    version: d7.version,
    name: "D7: Unused Tool Definitions",
    detect: d7.detect,
    defaultConfig: d7.defaultConfig,
    enabled: true,
  },
  {
    id: d8.id,
    version: d8.version,
    name: "D8: Retry Storm",
    detect: d8.detect,
    defaultConfig: d8.defaultConfig,
    enabled: true,
  },
];

export function listDetectors(): DetectorEntry[] {
  return detectors;
}

export function getDetector(id: string): DetectorEntry | undefined {
  return detectors.find((d) => d.id === id);
}

export function enableDetector(id: string, enabled: boolean): void {
  const detector = detectors.find((d) => d.id === id);
  if (detector) {
    detector.enabled = enabled;
  }
}

export function runAll(trace: TraceGraph, config?: Partial<RegistryConfig>): DetectorHit[] {
  const hits: DetectorHit[] = [];
  const enabledIds = config?.enabled || new Set<string>();
  const customConfigs = config?.configs || {};

  for (const detector of detectors) {
    // Skip if disabled
    if (!detector.enabled) continue;

    // Skip if explicitly disabled in config
    if (enabledIds.size > 0 && !enabledIds.has(detector.id)) continue;

    // Get config: use custom if provided, else default
    const detectorConfig = customConfigs[detector.id] ?? detector.defaultConfig;

    // Run detector
    const detectorHits = detector.detect(trace, detectorConfig);
    hits.push(...detectorHits);
  }

  return hits;
}

export function runDetector(
  detectorId: string,
  trace: TraceGraph,
  config?: unknown,
): DetectorHit[] {
  const detector = getDetector(detectorId);
  if (!detector) {
    return [];
  }

  const detectorConfig = config ?? detector.defaultConfig;
  return detector.detect(trace, detectorConfig);
}

export default {
  listDetectors,
  getDetector,
  enableDetector,
  runAll,
  runDetector,
};
