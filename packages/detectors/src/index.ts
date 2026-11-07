// Detectors package index
// D1-D8 waste detectors and registry
export const VERSION = "0.0.1";

// Individual detectors
export * as d1 from "./d1-loop";
export * as d2 from "./d2-redundant";
export * as d3 from "./d3-uncached";
export * as d4 from "./d4-oversized";
export * as d5 from "./d5-trajectory";
export * as d6 from "./d6-oversized-tool";
export * as d7 from "./d7-unused-tools";
export * as d8 from "./d8-retry";

// Registry
export {
  type DetectorEntry,
  type RegistryConfig,
  enableDetector,
  getDetector,
  listDetectors,
  runAll,
  runDetector,
} from "./registry";
