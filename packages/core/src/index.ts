// Core package index
// Schemas, types, pricing, constants, errors
export const VERSION = "0.0.1";

export {
  loadEnv,
  loadApiEnv,
  loadWebEnv,
  loadWorkerEnv,
  loadCliEnv,
  type Environment,
} from "./env";

// Types
export type {
  SpanKind,
  SpanStatus,
  TraceOutcome,
  OutcomeSource,
  NormalizedMessage,
  SpanNode,
  TraceGraph,
  DetectorHit,
  FixRecipe,
} from "./types/trace";

// Schemas
export {
  validateIngestBatch,
  type IngestBatch,
  type Span,
  type Usage,
  type Request,
  type Response,
  type SdkInfo,
} from "./schemas/ingest";

// Hash utilities
export {
  stableStringify,
  sha256,
  hashJson,
  normalizeMessage,
  normalizeMessages,
  dropVolatileFields,
  hashMessages,
  type NormalizedMessageForHash,
} from "./hash";

// Token counting
export {
  approximateTokens,
  countTokens,
  countTokensWithTiktoken,
  countToolDefTokens,
} from "./tokens";

// Pricing
export {
  computeCost,
  batchComputeCosts,
  sumCosts,
  type CostResult,
} from "./pricing/cost";
export { normalizeModelId, getModelInfo, getAllModels } from "./pricing/normalize";

// Billing
export {
  plans,
  getPlan,
  EARLY_ADOPTER_SEAT_LIMIT,
  calculateMonthlyCost,
  estimateMonthlyBill,
  type BillingPlan,
  type BillingPlanId,
} from "./billing/plans";

// Redaction
export {
  redactText,
  redactObject,
  getDefaultRedactionRules,
  type RedactionRule,
} from "./redaction";
