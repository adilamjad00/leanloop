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
} from "./env.js";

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
} from "./types/trace.js";

// Schemas
export {
  validateIngestBatch,
  type IngestBatch,
  type Span,
  type Usage,
  type Request,
  type Response,
  type SdkInfo,
} from "./schemas/ingest.js";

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
} from "./hash.js";

// Token counting
export {
  approximateTokens,
  countTokens,
  countTokensWithTiktoken,
  countToolDefTokens,
} from "./tokens.js";

// Pricing
export {
  computeCost,
  batchComputeCosts,
  sumCosts,
  type CostResult,
} from "./pricing/cost.js";
export { normalizeModelId, getModelInfo, getAllModels } from "./pricing/normalize.js";

// Billing
export {
  plans,
  getPlan,
  EARLY_ADOPTER_SEAT_LIMIT,
  calculateMonthlyCost,
  estimateMonthlyBill,
  type BillingPlan,
  type BillingPlanId,
} from "./billing/plans.js";

// Redaction
export {
  redactText,
  redactObject,
  getDefaultRedactionRules,
  type RedactionRule,
} from "./redaction.js";
