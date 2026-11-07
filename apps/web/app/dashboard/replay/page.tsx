import { Play, Plus, TrendingDown, CheckCircle, AlertCircle } from "lucide-react";

interface Experiment {
  id: string;
  findingId: string;
  findingTitle: string;
  patchStrategy: string;
  status: "queued" | "running" | "completed" | "failed";
  originalCost: number;
  patchedCost: number;
  savings: number;
  savingsPercent: number;
  samples: number;
  verdict: "pass" | "fail" | "inconclusive";
  createdAt: string;
}

const mockExperiments: Experiment[] = [
  {
    id: "exp-1",
    findingId: "f1",
    findingTitle: "Agent stuck in loop (3 repeats)",
    patchStrategy: "Loop detection & early exit",
    status: "completed",
    originalCost: 2.45,
    patchedCost: 0.89,
    savings: 1.56,
    savingsPercent: 63.7,
    samples: 10,
    verdict: "pass",
    createdAt: "2 hours ago",
  },
  {
    id: "exp-2",
    findingId: "f2",
    findingTitle: "Repeated prompt prefix without caching",
    patchStrategy: "Enable prompt caching",
    status: "running",
    originalCost: 1.23,
    patchedCost: 0.0,
    savings: 0,
    savingsPercent: 0,
    samples: 5,
    verdict: "pass",
    createdAt: "15 minutes ago",
  },
  {
    id: "exp-3",
    findingId: "f3",
    findingTitle: "Tool result flooding context",
    patchStrategy: "Reduce tool result verbosity",
    status: "queued",
    originalCost: 0.78,
    patchedCost: 0.0,
    savings: 0,
    savingsPercent: 0,
    samples: 8,
    verdict: "inconclusive",
    createdAt: "30 minutes ago",
  },
];

export default function ReplayLabPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Replay Lab</h1>
          <p className="mt-2 text-muted-foreground">
            Test fixes on sample traces to validate cost savings
          </p>
        </div>
        <button className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground hover:bg-primary/90">
          <Plus size={18} />
          New Experiment
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total Experiments</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {mockExperiments.length}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Completed</p>
          <p className="mt-2 text-3xl font-bold text-green-600 dark:text-green-400">
            {mockExperiments.filter((e) => e.status === "completed").length}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Avg Savings</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {(
              mockExperiments
                .filter((e) => e.status === "completed")
                .reduce((sum, e) => sum + e.savingsPercent, 0) /
              mockExperiments.filter((e) => e.status === "completed").length
            ).toFixed(1)}
            %
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Estimated Monthly Savings</p>
          <p className="mt-2 text-3xl font-bold text-green-600 dark:text-green-400">
            $
            {mockExperiments
              .filter((e) => e.status === "completed")
              .reduce((sum, e) => sum + e.savings * 30, 0)
              .toFixed(2)}
          </p>
        </div>
      </div>

      {/* Experiments List */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Active & Recent Experiments</h2>

        {mockExperiments.map((exp) => (
          <div
            key={exp.id}
            className="rounded-lg border border-border bg-card p-4 hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="font-semibold text-foreground">{exp.findingTitle}</h3>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                      exp.status === "completed"
                        ? "bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-400"
                        : exp.status === "running"
                          ? "bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-400"
                          : "bg-yellow-50 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-400"
                    }`}
                  >
                    {exp.status === "completed"
                      ? "✓ Complete"
                      : exp.status === "running"
                        ? "⟳ Running"
                        : "⏱ Queued"}
                  </span>
                </div>

                <p className="text-sm text-muted-foreground mb-3">{exp.patchStrategy}</p>

                <div className="grid gap-4 sm:grid-cols-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Original Cost</p>
                    <p className="mt-1 font-mono font-medium text-foreground">
                      ${exp.originalCost.toFixed(3)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Patched Cost</p>
                    <p className="mt-1 font-mono font-medium text-foreground">
                      ${exp.patchedCost.toFixed(3)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Savings</p>
                    <p className="mt-1 font-medium text-green-600 dark:text-green-400">
                      {exp.savingsPercent > 0 ? `${exp.savingsPercent.toFixed(1)}%` : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Samples</p>
                    <p className="mt-1 font-medium text-foreground">{exp.samples}</p>
                  </div>
                </div>
              </div>

              <div className="text-right">
                {exp.status === "completed" && (
                  <div className="flex items-center gap-2 mb-2">
                    {exp.verdict === "pass" ? (
                      <>
                        <CheckCircle size={20} className="text-green-600" />
                        <span className="text-sm font-medium text-green-600">Pass</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle size={20} className="text-yellow-600" />
                        <span className="text-sm font-medium text-yellow-600">
                          {exp.verdict}
                        </span>
                      </>
                    )}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">{exp.createdAt}</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-3 flex gap-2 pt-3 border-t border-border">
              <a
                href={`/dashboard/replay/${exp.id}`}
                className="text-sm text-primary hover:underline"
              >
                View Details →
              </a>
              {exp.status === "completed" && exp.verdict === "pass" && (
                <button className="ml-auto text-sm text-green-600 hover:text-green-700 font-medium">
                  Apply Patch
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Patch Library */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Patch Library</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Pre-built patches for common waste patterns
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {[
            {
              name: "Loop Detection",
              description: "Detect and exit loops early",
              estimate: "45-65% savings",
            },
            {
              name: "Prompt Caching",
              description: "Cache repeated prompt prefixes",
              estimate: "30-50% savings",
            },
            {
              name: "Context Reduction",
              description: "Trim unnecessary context",
              estimate: "20-35% savings",
            },
            {
              name: "Tool Optimization",
              description: "Reduce tool result verbosity",
              estimate: "15-25% savings",
            },
          ].map((patch, i) => (
            <button
              key={i}
              className="rounded-lg border border-border bg-muted/30 p-3 hover:bg-muted/50 transition-colors text-left"
            >
              <h3 className="font-medium text-foreground">{patch.name}</h3>
              <p className="text-sm text-muted-foreground mt-1">{patch.description}</p>
              <p className="text-xs text-green-600 dark:text-green-400 mt-2">
                {patch.estimate}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
