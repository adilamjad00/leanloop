"use client";

import { ChevronDown, Copy, ExternalLink } from "lucide-react";
import { useState } from "react";

interface Span {
  id: string;
  name: string;
  model?: string;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  startTime: number;
  duration: number;
  status: "success" | "error";
}

interface TraceDetail {
  traceId: string;
  taskType: string;
  outcome: "success" | "failure";
  totalCost: number;
  totalDuration: number;
  spans: Span[];
}

const mockTrace: TraceDetail = {
  traceId: "trace-abc123",
  taskType: "search",
  outcome: "success",
  totalCost: 0.042,
  totalDuration: 2345,
  spans: [
    {
      id: "span-1",
      name: "search_query_embedding",
      model: "text-embedding-3-small",
      inputTokens: 42,
      outputTokens: 0,
      cost: 0.0021,
      startTime: 0,
      duration: 145,
      status: "success",
    },
    {
      id: "span-2",
      name: "retrieve_documents",
      inputTokens: 0,
      outputTokens: 0,
      cost: 0.0001,
      startTime: 145,
      duration: 523,
      status: "success",
    },
    {
      id: "span-3",
      name: "rerank_results",
      model: "gpt-3.5-turbo",
      inputTokens: 1240,
      outputTokens: 89,
      cost: 0.0031,
      startTime: 668,
      duration: 234,
      status: "success",
    },
    {
      id: "span-4",
      name: "generate_summary",
      model: "gpt-4",
      inputTokens: 2845,
      outputTokens: 412,
      cost: 0.0147,
      startTime: 902,
      duration: 1443,
      status: "success",
    },
  ],
};

function SpanRow({ span, maxDuration }: { span: Span; maxDuration: number }) {
  const [expanded, setExpanded] = useState(false);
  const startPercent = (span.startTime / maxDuration) * 100;
  const widthPercent = (span.duration / maxDuration) * 100;

  return (
    <div key={span.id} className="border-b border-border">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 text-left hover:bg-muted/50 transition-colors flex items-center gap-3"
      >
        <ChevronDown size={16} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-medium text-foreground">{span.name}</span>
            {span.model && <span className="text-xs text-muted-foreground">{span.model}</span>}
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                span.status === "success"
                  ? "bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-400"
                  : "bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-400"
              }`}
            >
              {span.status === "success" ? "✓" : "✗"}
            </span>
          </div>

          {/* Waterfall bar */}
          <div className="relative h-6 bg-muted rounded overflow-hidden">
            <div
              className="absolute h-full bg-primary/70 rounded transition-all"
              style={{
                left: `${startPercent}%`,
                width: `${widthPercent}%`,
                minWidth: "2px",
              }}
              title={`${span.duration}ms`}
            />
          </div>
        </div>

        <div className="text-right text-sm">
          <p className="font-medium text-foreground">${span.cost.toFixed(4)}</p>
          <p className="text-xs text-muted-foreground">{span.duration}ms</p>
        </div>
      </button>

      {expanded && (
        <div className="px-4 py-3 bg-muted/30 border-t border-border text-sm space-y-2">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-muted-foreground">Input Tokens</p>
              <p className="font-mono text-foreground">{span.inputTokens}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Output Tokens</p>
              <p className="font-mono text-foreground">{span.outputTokens}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Start Time</p>
              <p className="font-mono text-foreground">{span.startTime}ms</p>
            </div>
            <div>
              <p className="text-muted-foreground">Duration</p>
              <p className="font-mono text-foreground">{span.duration}ms</p>
            </div>
          </div>
          {span.model && (
            <div>
              <p className="text-muted-foreground">Model</p>
              <p className="font-mono text-foreground">{span.model}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function TraceDetailPage() {
  const [copied, setCopied] = useState(false);

  const copyTraceId = () => {
    navigator.clipboard.writeText(mockTrace.traceId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Trace Detail</h1>
          <div className="mt-2 flex items-center gap-2">
            <code className="text-sm font-mono bg-muted px-2 py-1 rounded text-muted-foreground">
              {mockTrace.traceId}
            </code>
            <button
              onClick={copyTraceId}
              className="p-1 hover:bg-muted rounded transition-colors"
              title="Copy trace ID"
            >
              <Copy size={16} className="text-muted-foreground hover:text-foreground" />
            </button>
            {copied && <span className="text-xs text-green-600 dark:text-green-400">Copied!</span>}
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Task Type</p>
          <p className="mt-2 text-2xl font-bold text-foreground capitalize">{mockTrace.taskType}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Outcome</p>
          <p
            className={`mt-2 text-2xl font-bold ${
              mockTrace.outcome === "success"
                ? "text-green-600 dark:text-green-400"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            {mockTrace.outcome === "success" ? "✓ Success" : "✗ Failed"}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total Cost</p>
          <p className="mt-2 text-2xl font-bold text-foreground">
            ${mockTrace.totalCost.toFixed(4)}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Duration</p>
          <p className="mt-2 text-2xl font-bold text-foreground">{mockTrace.totalDuration}ms</p>
        </div>
      </div>

      {/* Waterfall timeline */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 bg-muted/50 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground">Span Timeline</h3>
          <p className="text-xs text-muted-foreground mt-1">
            {mockTrace.spans.length} spans • Total: {mockTrace.totalDuration}ms
          </p>
        </div>

        <div className="divide-y divide-border">
          {mockTrace.spans.map((span) => (
            <SpanRow key={span.id} span={span} maxDuration={mockTrace.totalDuration} />
          ))}
        </div>
      </div>

      {/* Token summary */}
      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="text-sm font-semibold text-foreground mb-3">Token Summary</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-sm text-muted-foreground">Total Input Tokens</p>
            <p className="mt-2 text-xl font-bold text-foreground">
              {mockTrace.spans.reduce((sum, s) => sum + s.inputTokens, 0)}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Total Output Tokens</p>
            <p className="mt-2 text-xl font-bold text-foreground">
              {mockTrace.spans.reduce((sum, s) => sum + s.outputTokens, 0)}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Total Cost</p>
            <p className="mt-2 text-xl font-bold text-green-600 dark:text-green-400">
              ${mockTrace.totalCost.toFixed(4)}
            </p>
          </div>
        </div>
      </div>

      {/* Model breakdown */}
      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="text-sm font-semibold text-foreground mb-3">Model Breakdown</h3>
        <div className="space-y-2">
          {Array.from(
            new Map(mockTrace.spans.filter((s) => s.model).map((s) => [s.model, s])).entries(),
          ).map(([model, span]) => (
            <div
              key={model}
              className="flex items-center justify-between p-3 rounded-lg border border-border/50 hover:bg-muted"
            >
              <span className="text-sm font-medium text-foreground">{model}</span>
              <span className="text-sm text-muted-foreground">
                {mockTrace.spans
                  .filter((s) => s.model === model)
                  .reduce((sum, s) => sum + s.cost, 0)
                  .toFixed(4)}{" "}
                cost
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
