# Detectors Specification

Detectors live in `packages/detectors`. Pure TypeScript, no I/O, deterministic. Input: an assembled `TraceGraph`. Output: zero or more `DetectorHit`.

## 1. Shared types

```ts
type SpanKind = 'llm' | 'tool' | 'retrieval' | 'agent' | 'chain' | 'embedding' | 'custom';

interface SpanNode {
  spanId: string;
  parentSpanId: string | null;
  kind: SpanKind;
  name: string;               // tool name, agent name, or operation
  startTime: number;          // epoch ms
  endTime: number;
  status: 'ok' | 'error';
  model?: string;             // normalized model id
  provider?: string;
  inputTokens?: number;
  outputTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  reasoningTokens?: number;
  costUsd: number;            // computed or reported
  inputHash?: string;         // sha256 of normalized input
  outputHash?: string;
  messages?: NormalizedMessage[];   // absent in hash_only mode
  messageHashes?: string[];         // per message, always present for llm spans
  toolDefsHash?: string;            // hash of tool schema list sent
  toolDefs?: { name: string; tokens: number }[];
  toolCallsRequested?: { name: string; argsHash: string }[];
  toolArgsHash?: string;      // for tool spans
  resultTokens?: number;      // for tool and retrieval spans
  attributes: Record<string, unknown>;
}

interface TraceGraph {
  traceId: string;
  projectId: string;
  taskType: string | null;
  outcome: 'success' | 'failure' | 'unknown';
  outcomeSource: 'sdk' | 'event' | 'rule' | 'inferred' | null;
  spans: SpanNode[];          // ordered by startTime
  totalCostUsd: number;
}

interface DetectorHit {
  detectorId: string;         // 'D1_LOOP'
  fingerprint: string;        // stable grouping key, see each detector
  severity: 'low' | 'medium' | 'high';
  wastedCostUsd: number;      // cost attributable to waste in this trace
  wastedTokens: number;
  evidenceSpanIds: string[];
  details: Record<string, unknown>;
  fixRecipe: FixRecipe;
}

type FixRecipe =
  | { type: 'enable_prompt_cache'; provider: string; prefixMessages: number }
  | { type: 'swap_model'; spanName: string; from: string; to: string }
  | { type: 'trim_tool_result'; toolName: string; maxTokens: number }
  | { type: 'prune_tool_defs'; spanName: string; removeTools: string[] }
  | { type: 'dedupe_tool_call'; toolName: string; cacheTtlSec: number }
  | { type: 'cap_steps'; agentName: string; maxSteps: number }
  | { type: 'cap_output_tokens'; spanName: string; maxTokens: number }
  | { type: 'summarize_history'; agentName: string; afterStep: number; keepLast: number }
  | { type: 'retry_policy'; target: string; maxRetries: number; backoff: 'exponential' };
```

Every detector exports: `id`, `version`, `defaultConfig`, `detect(trace, config): DetectorHit[]`.

## 2. Detectors in MVP

### D1_LOOP: Repeated agent step loop
- Logic: within one trace, find sequences of llm spans under the same parent where consecutive `inputHash` similarity (normalized messages minus the newest turn) and the same `toolCallsRequested` names repeat at least `minRepeats` (default 3) times, with no new tool result content (result hash repeats).
- Waste: cost of repeats beyond the first two.
- Fingerprint: `D1|{agentName}|{toolNameSequence}`.
- Fix: `cap_steps` plus loop break suggestion text.
- Severity: high if trace outcome is failure or wasted cost over $0.10.

### D2_REDUNDANT_TOOL_CALL: Same tool, same args, same trace
- Logic: group tool spans by (name, toolArgsHash). Any group with count over 1 where results identical (outputHash equal) or no state-changing marker is redundant. Tools listed in project config `mutatingTools` are excluded.
- Waste: tool span cost (if reported) plus the downstream LLM tokens spent re-ingesting the duplicate result (resultTokens times input price of next llm span).
- Fingerprint: `D2|{toolName}`.
- Fix: `dedupe_tool_call` with TTL default 300.

### D3_UNCACHED_PREFIX: Repeated prompt prefix without cache
- Logic: across llm spans in the trace (and across traces of the same task type in aggregation), compute the longest common prefix of `messageHashes`. If the shared prefix exceeds `minPrefixTokens` (default 1024) and `cacheReadTokens` is zero or under 20% of the prefix on spans after the first, flag.
- Waste: (prefixTokens times spans after first) times (input price minus cache read price).
- Fingerprint: `D3|{model}|{prefixHashFirst3}`.
- Fix: `enable_prompt_cache` with provider-specific guidance (Anthropic `cache_control` breakpoints, OpenAI automatic caching needs stable prefix ordering).

### D4_OVERSIZED_MODEL: Expensive model on simple step
- Logic: for llm spans with a frontier-tier model (price table tier `premium`), flag when all hold: output tokens under 150, no tool call or a single tool call with small args, input under 4k tokens, and the same span name across the task type shows low output variance (classification-like). Uses aggregate stats from the last 7 days when available.
- Waste: span cost minus estimated cost on recommended cheaper model from the same provider family (price table `downgradeTo`).
- Fingerprint: `D4|{spanName}|{model}`.
- Fix: `swap_model`. Confidence starts low and becomes high only after a passing replay.

### D5_TRAJECTORY_BLOAT: History grows linearly every step
- Logic: in agent loops with at least 6 llm steps, fit input tokens vs step index. If slope over `minSlopeTokens` (default 1500 per step) and final step input over 30k tokens, flag.
- Waste: tokens above a counterfactual where history after step `k` is summarized to 2k tokens (k = 4 default).
- Fingerprint: `D5|{agentName}`.
- Fix: `summarize_history`.

### D6_OVERSIZED_TOOL_RESULT: Tool output floods context
- Logic: tool or retrieval span with `resultTokens` over `maxResultTokens` (default 4000), where the next llm span output is short relative to result (ratio under 0.05), repeated across traces.
- Waste: (resultTokens minus maxResultTokens) times input price, times number of later llm spans that carry the result in history.
- Fingerprint: `D6|{toolName}`.
- Fix: `trim_tool_result`.

### D7_UNUSED_TOOL_DEFS: Tool schemas sent but never used
- Logic: aggregation-level detector. For each span name over the last 7 days, list tools present in `toolDefs` and tools ever called. Tools never called in over 200 spans are unused.
- Waste: sum of unused tool token sizes times count of spans times input price (net of cache).
- Fingerprint: `D7|{spanName}`.
- Fix: `prune_tool_defs`.

### D8_RETRY_STORM: Errors followed by identical retries
- Logic: consecutive llm or tool spans with status error followed by a span with the same inputHash, at least 3 in a row, or retries without backoff (gap under 200 ms).
- Waste: cost of failed attempts.
- Fingerprint: `D8|{target}|{errorClass}`.
- Fix: `retry_policy`.

## 3. Post-MVP detectors (Phase 7+)

- D9_OUTPUT_OVERRUN: max_tokens far above observed output, with reasoning tokens unused.
- D10_DUPLICATE_RETRIEVAL_CHUNKS: same chunk ids injected multiple times per trace.
- D11_SUBAGENT_FANOUT: sub-agents spawned for work done by the parent already.
- D12_REASONING_EFFORT_MISMATCH: high reasoning effort on simple steps.
- D13_FAILED_TASK_COST: high spend concentrated in failed tasks, with step where failure became certain.

## 4. Aggregation and impact

1. Hits are written to `detector_hits` per trace.
2. Aggregator groups by (project_id, detector_id, fingerprint) into `findings`, rolling 30-day window.
3. Monthly savings estimate = (sum wastedCostUsd in last 7 days / 7) times 30. If less than 7 days of data, scale from available days and set confidence to low.
4. CPST delta = estimated monthly savings / estimated monthly successful tasks for affected task types.
5. Confidence:
   - low: under 20 occurrences or inferred outcomes only or price data computed with unknown model.
   - medium: 20+ occurrences and deterministic waste (D2, D3, D7, D8).
   - high: medium plus passing replay, or D3 with exact pricing.

## 5. Testing rules

- Each detector has a `__fixtures__` folder with positive and negative traces as JSON.
- Golden tests snapshot hits for fixtures.
- Property tests: detectors never throw on random valid traces (fast-check).
- Performance: all D1 to D8 run on a 500-span trace in under 20 ms.
