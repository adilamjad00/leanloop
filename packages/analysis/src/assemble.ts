import type { OutcomeSource, SpanNode, TraceGraph, TraceOutcome } from "@leanloop/core";

export interface AssemblyInput {
  projectId: string;
  traceId: string;
  spans: SpanNode[];
  taskType?: string | null;
  outcome?: TraceOutcome;
  outcomeSource?: OutcomeSource;
}

export function assembleTrace(input: AssemblyInput): TraceGraph {
  const { projectId, traceId, spans: inputSpans, taskType: providedTaskType } = input;

  // Deduplicate by spanId, keeping the first occurrence
  const seen = new Set<string>();
  const dedupedSpans = inputSpans.filter((span) => {
    if (seen.has(span.spanId)) {
      return false;
    }
    seen.add(span.spanId);
    return true;
  });

  // Sort by startTime
  const sortedSpans = dedupedSpans.sort((a, b) => a.startTime - b.startTime);

  // Validate parent links
  const spanIds = new Set(sortedSpans.map((s) => s.spanId));
  const validatedSpans = sortedSpans.map((span) => {
    if (span.parentSpanId !== null && !spanIds.has(span.parentSpanId)) {
      return { ...span, parentSpanId: null };
    }
    return span;
  });

  // Derive task type: from provided value, root span attribute, or root span name
  const taskType = deriveTaskType(validatedSpans, providedTaskType);

  // Compute total cost
  const totalCostUsd = computeTotalCost(validatedSpans);

  // Infer outcome if not provided
  const outcome = input.outcome || "unknown";
  const outcomeSource = input.outcomeSource || null;

  return {
    traceId,
    projectId,
    taskType,
    outcome,
    outcomeSource,
    spans: validatedSpans,
    totalCostUsd,
  };
}

function deriveTaskType(spans: SpanNode[], provided: string | null | undefined): string | null {
  // If provided, use it
  if (provided) {
    return provided;
  }

  // Find root span (no parent)
  const rootSpan = spans.find((s) => s.parentSpanId === null);
  if (!rootSpan) {
    return null;
  }

  // Check root span taskType attribute
  const attributes = rootSpan.attributes || {};
  if (typeof attributes.taskType === "string") {
    return attributes.taskType;
  }

  // Fallback to root span name
  return rootSpan.name || null;
}

function computeTotalCost(spans: SpanNode[]): number {
  return spans.reduce((sum, span) => {
    const cost = span.costUsd ?? 0;
    return sum + Math.max(0, cost);
  }, 0);
}

export interface InferOutcomeInput {
  trace: TraceGraph;
  explicitSuccess?: boolean;
  outcomeEvent?: { outcome: TraceOutcome };
  evalRuleResult?: boolean;
  hasErrors?: boolean;
  hasFailureDetectorHit?: boolean;
}

export function inferOutcome(input: InferOutcomeInput): {
  outcome: TraceOutcome;
  source: OutcomeSource;
} {
  // Level 1: Explicit SDK signal
  if (input.explicitSuccess !== undefined) {
    return {
      outcome: input.explicitSuccess ? "success" : "failure",
      source: "sdk",
    };
  }

  // Level 2: Outcome event
  if (input.outcomeEvent) {
    return {
      outcome: input.outcomeEvent.outcome,
      source: "event",
    };
  }

  // Level 3: Eval rule
  if (input.evalRuleResult !== undefined) {
    return {
      outcome: input.evalRuleResult ? "success" : "failure",
      source: "rule",
    };
  }

  // Level 4: Inferred from trace completion and detectors
  const hasErrors = input.hasErrors ?? false;
  const hasFailureDetectorHit = input.hasFailureDetectorHit ?? false;

  if (hasErrors || hasFailureDetectorHit) {
    return {
      outcome: "failure",
      source: "inferred",
    };
  }

  return {
    outcome: "success",
    source: "inferred",
  };
}
