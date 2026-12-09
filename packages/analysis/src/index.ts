// Analysis package index
// Trace assembly, aggregation, impact, CPST math
export const VERSION = "0.0.1";

export {
  assembleTrace,
  inferOutcome,
  type AssemblyInput,
  type InferOutcomeInput,
} from "./assemble";

export {
  aggregateHits,
  rankFindings,
  type DetectorHitWithTimestamp,
  type Finding,
} from "./aggregate";

export {
  calculateCpst,
  calculateCpstDelta,
  estimateMonthlyCost,
  type CpstResult,
  type TraceSummary,
} from "./cpst";

export {
  renderWasteReportPdf,
  type ReportPdfInput,
  type ReportPdfSection,
} from "./report-pdf";
