export type SpanKind = "llm" | "tool" | "retrieval" | "agent" | "chain" | "embedding" | "custom";
export type SpanStatus = "ok" | "error";
export type TraceOutcome = "success" | "failure" | "unknown";
export type OutcomeSource = "sdk" | "event" | "rule" | "inferred" | null;
export interface NormalizedMessage {
    role: string;
    content: string;
}
export interface SpanNode {
    spanId: string;
    parentSpanId: string | null;
    kind: SpanKind;
    name: string;
    startTime: number;
    endTime: number;
    status: SpanStatus;
    model?: string;
    provider?: string;
    inputTokens?: number;
    outputTokens?: number;
    cacheReadTokens?: number;
    cacheWriteTokens?: number;
    reasoningTokens?: number;
    costUsd: number | null;
    inputHash?: string;
    outputHash?: string;
    messages?: NormalizedMessage[];
    messageHashes?: string[];
    toolDefsHash?: string;
    toolDefs?: {
        name: string;
        tokens: number;
    }[];
    toolCallsRequested?: {
        name: string;
        argsHash: string;
    }[];
    toolArgsHash?: string;
    resultTokens?: number;
    attributes: Record<string, unknown>;
}
export interface TraceGraph {
    traceId: string;
    projectId: string;
    taskType: string | null;
    outcome: TraceOutcome;
    outcomeSource: OutcomeSource;
    spans: SpanNode[];
    totalCostUsd: number;
}
export interface DetectorHit {
    detectorId: string;
    fingerprint: string;
    severity: "low" | "medium" | "high";
    wastedCostUsd: number;
    wastedTokens: number;
    evidenceSpanIds: string[];
    details: Record<string, unknown>;
    fixRecipe: FixRecipe;
}
export type FixRecipe = {
    type: "enable_prompt_cache";
    provider: string;
    prefixMessages: number;
} | {
    type: "swap_model";
    spanName: string;
    from: string;
    to: string;
} | {
    type: "trim_tool_result";
    toolName: string;
    maxTokens: number;
} | {
    type: "prune_tool_defs";
    spanName: string;
    removeTools: string[];
} | {
    type: "dedupe_tool_call";
    toolName: string;
    cacheTtlSec: number;
} | {
    type: "cap_steps";
    agentName: string;
    maxSteps: number;
} | {
    type: "cap_output_tokens";
    spanName: string;
    maxTokens: number;
} | {
    type: "summarize_history";
    agentName: string;
    afterStep: number;
    keepLast: number;
} | {
    type: "retry_policy";
    target: string;
    maxRetries: number;
    backoff: "exponential";
};
//# sourceMappingURL=trace.d.ts.map