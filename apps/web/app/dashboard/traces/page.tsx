import { Clock, TrendingDown } from "lucide-react";

interface Trace {
  id: string;
  traceId: string;
  taskType: string;
  cost: number;
  spanCount: number;
  outcome: "success" | "failure" | "unknown";
  timestamp: string;
  models: string[];
}

const mockTraces: Trace[] = [
  {
    id: "t1",
    traceId: "trace-abc123",
    taskType: "search",
    cost: 0.042,
    spanCount: 12,
    outcome: "success",
    timestamp: "2 minutes ago",
    models: ["gpt-4", "gpt-3.5-turbo"],
  },
  {
    id: "t2",
    traceId: "trace-def456",
    taskType: "summarize",
    cost: 0.035,
    spanCount: 8,
    outcome: "success",
    timestamp: "15 minutes ago",
    models: ["claude-3-opus"],
  },
  {
    id: "t3",
    traceId: "trace-ghi789",
    taskType: "classify",
    cost: 0.028,
    spanCount: 5,
    outcome: "failure",
    timestamp: "1 hour ago",
    models: ["gpt-4"],
  },
  {
    id: "t4",
    traceId: "trace-jkl012",
    taskType: "search",
    cost: 0.051,
    spanCount: 18,
    outcome: "success",
    timestamp: "2 hours ago",
    models: ["gpt-4", "gpt-3.5-turbo", "retriever"],
  },
];

function getOutcomeBadge(outcome: string) {
  switch (outcome) {
    case "success":
      return (
        <span className="inline-flex items-center rounded-full bg-green-50 dark:bg-green-950 px-2 py-1 text-xs font-medium text-green-700 dark:text-green-400">
          ✓ Success
        </span>
      );
    case "failure":
      return (
        <span className="inline-flex items-center rounded-full bg-red-50 dark:bg-red-950 px-2 py-1 text-xs font-medium text-red-700 dark:text-red-400">
          ✗ Failed
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded-full bg-gray-50 dark:bg-gray-950 px-2 py-1 text-xs font-medium text-gray-700 dark:text-gray-400">
          ? Unknown
        </span>
      );
  }
}

export default function TracesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Traces</h1>
        <p className="mt-2 text-muted-foreground">
          View individual agent execution traces with span details
        </p>
      </div>

      {/* Filter bar */}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Search trace ID..."
          className="flex-1 rounded-lg border border-input bg-background px-4 py-2 text-sm placeholder-muted-foreground hover:bg-muted"
        />
        <select className="rounded-lg border border-input bg-background px-4 py-2 text-sm hover:bg-muted">
          <option>All Task Types</option>
          <option>Search</option>
          <option>Summarize</option>
          <option>Classify</option>
        </select>
      </div>

      {/* Traces table */}
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Trace ID</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Task Type</th>
              <th className="px-4 py-3 text-center font-medium text-muted-foreground">Spans</th>
              <th className="px-4 py-3 text-center font-medium text-muted-foreground">Outcome</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Cost</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Time</th>
            </tr>
          </thead>
          <tbody>
            {mockTraces.map((trace) => (
              <tr
                key={trace.id}
                className="border-b border-border hover:bg-muted/50 transition-colors"
              >
                <td className="px-4 py-3">
                  <a
                    href={`/dashboard/traces/${trace.id}`}
                    className="font-mono text-primary hover:underline"
                  >
                    {trace.traceId}
                  </a>
                </td>
                <td className="px-4 py-3 capitalize text-foreground">{trace.taskType}</td>
                <td className="px-4 py-3 text-center text-foreground">{trace.spanCount}</td>
                <td className="px-4 py-3 text-center">{getOutcomeBadge(trace.outcome)}</td>
                <td className="px-4 py-3 text-right font-medium text-foreground">
                  ${trace.cost.toFixed(3)}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{trace.timestamp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Showing <strong>4</strong> of <strong>1,245</strong> traces
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-lg border border-input bg-background px-4 py-2 text-sm hover:bg-muted"
          >
            ← Previous
          </button>
          <button
            type="button"
            className="rounded-lg border border-input bg-background px-4 py-2 text-sm hover:bg-muted"
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}
