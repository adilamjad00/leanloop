import { AlertCircle, AlertTriangle, CheckCircle, Eye, TrendingDown } from "lucide-react";

interface Finding {
  id: string;
  title: string;
  detector: string;
  severity: "low" | "medium" | "high";
  occurrences: number;
  monthlySavings: number;
  confidence: "low" | "medium" | "high";
  status: "open" | "accepted" | "fixed";
  lastSeen: string;
}

const mockFindings: Finding[] = [
  {
    id: "f1",
    title: "Agent stuck in loop (3 repeats)",
    detector: "D1_LOOP",
    severity: "high",
    occurrences: 18,
    monthlySavings: 47.32,
    confidence: "high",
    status: "open",
    lastSeen: "2 hours ago",
  },
  {
    id: "f2",
    title: "Repeated prompt prefix without caching (2.3k tokens)",
    detector: "D3_UNCACHED_PREFIX",
    severity: "high",
    occurrences: 245,
    monthlySavings: 31.45,
    confidence: "high",
    status: "open",
    lastSeen: "15 minutes ago",
  },
  {
    id: "f3",
    title: "Tool result flooding context",
    detector: "D6_OVERSIZED_TOOL_RESULT",
    severity: "medium",
    occurrences: 89,
    monthlySavings: 22.18,
    confidence: "medium",
    status: "open",
    lastSeen: "1 hour ago",
  },
  {
    id: "f4",
    title: "Redundant tool calls (search)",
    detector: "D2_REDUNDANT_TOOL_CALL",
    severity: "medium",
    occurrences: 34,
    monthlySavings: 18.92,
    confidence: "medium",
    status: "accepted",
    lastSeen: "3 hours ago",
  },
];

function getSeverityColor(severity: string) {
  switch (severity) {
    case "high":
      return "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950";
    case "medium":
      return "text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950";
    case "low":
      return "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950";
    default:
      return "";
  }
}

function getStatusIcon(status: string) {
  switch (status) {
    case "fixed":
      return <CheckCircle size={16} className="text-green-600" />;
    case "accepted":
      return <AlertTriangle size={16} className="text-yellow-600" />;
    default:
      return <AlertCircle size={16} className="text-red-600" />;
  }
}

export default function FindingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Findings</h1>
        <p className="mt-2 text-muted-foreground">
          Waste issues ranked by estimated monthly savings
        </p>
      </div>

      {/* Filter bar */}
      <div className="flex gap-2">
        <select className="rounded-lg border border-input bg-background px-4 py-2 text-sm hover:bg-muted">
          <option>All Severities</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>
        <select className="rounded-lg border border-input bg-background px-4 py-2 text-sm hover:bg-muted">
          <option>Open Issues</option>
          <option>Accepted</option>
          <option>Fixed</option>
        </select>
      </div>

      {/* Findings list */}
      <div className="space-y-3">
        {mockFindings.map((finding) => (
          <a
            key={finding.id}
            href={`/dashboard/findings/${finding.id}`}
            className="block rounded-lg border border-border bg-card p-4 hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  {getStatusIcon(finding.status)}
                  <h3 className="font-semibold text-foreground">{finding.title}</h3>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${getSeverityColor(
                      finding.severity,
                    )}`}
                  >
                    {finding.severity}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-3 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <span className="font-mono">{finding.occurrences}</span> occurrences
                  </span>
                  <span className="flex items-center gap-1">
                    Confidence: <strong>{finding.confidence}</strong>
                  </span>
                  <span>Last seen: {finding.lastSeen}</span>
                </div>
              </div>

              <div className="text-right">
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  ${finding.monthlySavings.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground">monthly savings</p>
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-3 h-2 w-full rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.min(finding.occurrences / 20, 100)}%` }}
              />
            </div>
          </a>
        ))}
      </div>

      {/* Summary */}
      <div className="rounded-lg border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          <strong>{mockFindings.length} findings</strong> detected • <strong>$120/mo</strong>{" "}
          estimated avoidable spend • <strong>245</strong> total occurrences
        </p>
      </div>
    </div>
  );
}
