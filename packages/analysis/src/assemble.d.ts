import type { OutcomeSource, SpanNode, TraceGraph, TraceOutcome } from "@leanloop/core";
export interface AssemblyInput {
    projectId: string;
    traceId: string;
    spans: SpanNode[];
    taskType?: string | null;
    outcome?: TraceOutcome;
    outcomeSource?: OutcomeSource;
}
export declare function assembleTrace(input: AssemblyInput): TraceGraph;
export interface InferOutcomeInput {
    trace: TraceGraph;
    explicitSuccess?: boolean;
    outcomeEvent?: {
        outcome: TraceOutcome;
    };
    evalRuleResult?: boolean;
    hasErrors?: boolean;
    hasFailureDetectorHit?: boolean;
}
export declare function inferOutcome(input: InferOutcomeInput): {
    outcome: TraceOutcome;
    source: OutcomeSource;
};
//# sourceMappingURL=assemble.d.ts.map