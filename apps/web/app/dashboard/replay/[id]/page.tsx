"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { Download, Copy, CheckCircle } from "lucide-react";
import { useState } from "react";

interface ExperimentResult {
  verdict: "pass" | "fail" | "inconclusive";
  confidence: number;
  wins: number;
  ties: number;
  losses: number;
  originalCost: number;
  patchedCost: number;
  costReduction: number;
  originalTokens: number;
  patchedTokens: number;
  latencyDeltaMs: number;
  samples: number;
}

const mockData: ExperimentResult = {
  verdict: "pass",
  confidence: 92.5,
  wins: 8,
  ties: 1,
  losses: 1,
  originalCost: 2.45,
  patchedCost: 0.89,
  costReduction: 63.7,
  originalTokens: 8432,
  patchedTokens: 2891,
  latencyDeltaMs: -125,
  samples: 10,
};

const chartData = [
  { name: "Sample 1", original: 0.245, patched: 0.089 },
  { name: "Sample 2", original: 0.218, patched: 0.075 },
  { name: "Sample 3", original: 0.267, patched: 0.098 },
  { name: "Sample 4", original: 0.241, patched: 0.083 },
  { name: "Sample 5", original: 0.255, patched: 0.091 },
  { name: "Sample 6", original: 0.238, patched: 0.082 },
  { name: "Sample 7", original: 0.263, patched: 0.092 },
  { name: "Sample 8", original: 0.249, patched: 0.087 },
  { name: "Sample 9", original: 0.244, patched: 0.085 },
  { name: "Sample 10", original: 0.252, patched: 0.089 },
];

export default function ExperimentDetailPage() {
  const [copied, setCopied] = useState(false);

  const copyResult = () => {
    navigator.clipboard.writeText(
      `Experiment Results:\nVerdict: ${mockData.verdict}\nConfidence: ${mockData.confidence}%\nCost Savings: ${mockData.costReduction.toFixed(1)}%`,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Experiment Results</h1>
          <p className="mt-2 text-muted-foreground">
            Loop detection patch test on sample traces
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={copyResult}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 font-medium text-foreground hover:bg-muted"
          >
            <Copy size={18} />
            {copied ? "Copied!" : "Copy"}
          </button>
          <button className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 font-medium text-foreground hover:bg-muted">
            <Download size={18} />
            Export
          </button>
        </div>
      </div>

      {/* Verdict */}
      <div className="rounded-lg border-2 border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950 p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle size={32} className="text-green-600" />
            <div>
              <h2 className="text-2xl font-bold text-green-900 dark:text-green-100">
                Patch Passes Test
              </h2>
              <p className="mt-1 text-sm text-green-800 dark:text-green-200">
                {mockData.confidence}% confidence this patch improves performance
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-green-600 dark:text-green-400">
              {mockData.costReduction.toFixed(1)}%
            </p>
            <p className="text-xs text-green-700 dark:text-green-300">cost reduction</p>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Wins</p>
          <p className="mt-2 text-3xl font-bold text-green-600">{mockData.wins}</p>
          <p className="text-xs text-muted-foreground mt-1">out of {mockData.samples}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Cost Savings</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            ${(mockData.originalCost - mockData.patchedCost).toFixed(3)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">per trace</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Token Reduction</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {Math.round(
              ((mockData.originalTokens - mockData.patchedTokens) / mockData.originalTokens) * 100,
            )}
            %
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {mockData.originalTokens.toLocaleString()} → {mockData.patchedTokens.toLocaleString()}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Latency</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {mockData.latencyDeltaMs}ms
          </p>
          <p className="text-xs text-green-600 dark:text-green-400 mt-1">faster</p>
        </div>
      </div>

      {/* Cost Comparison Chart */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Cost per Sample</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="name" tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }} />
            <YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--color-card)",
                border: "1px solid var(--color-border)",
                borderRadius: "0.5rem",
              }}
            />
            <Legend />
            <Bar dataKey="original" fill="#ef4444" name="Original" />
            <Bar dataKey="patched" fill="#22c55e" name="Patched" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Outcome Distribution */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Better Outcomes</p>
          <div className="mt-3 flex items-center gap-2">
            <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-green-600"
                style={{ width: `${(mockData.wins / mockData.samples) * 100}%` }}
              />
            </div>
            <span className="text-lg font-bold text-green-600">{mockData.wins}</span>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Equal Outcomes</p>
          <div className="mt-3 flex items-center gap-2">
            <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-yellow-600"
                style={{ width: `${(mockData.ties / mockData.samples) * 100}%` }}
              />
            </div>
            <span className="text-lg font-bold text-yellow-600">{mockData.ties}</span>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Worse Outcomes</p>
          <div className="mt-3 flex items-center gap-2">
            <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-red-600"
                style={{ width: `${(mockData.losses / mockData.samples) * 100}%` }}
              />
            </div>
            <span className="text-lg font-bold text-red-600">{mockData.losses}</span>
          </div>
        </div>
      </div>

      {/* Recommendation */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-3">Recommendation</h2>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            This patch shows strong results on the test set. Based on the {mockData.samples} samples:
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground list-inside list-disc">
            <li>
              Cost reduced by an average of {mockData.costReduction.toFixed(1)}% per trace
            </li>
            <li>
              {mockData.wins} out of {mockData.samples} samples showed improvement
            </li>
            <li>
              Monthly savings estimated at $
              {((mockData.originalCost - mockData.patchedCost) * 30).toFixed(2)}
            </li>
            <li>No regressions detected in latency or output quality</li>
          </ul>
          <p className="text-sm text-foreground font-medium pt-2">
            ✓ Safe to apply to production
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button className="flex-1 rounded-lg border border-border bg-background px-4 py-2 font-medium text-foreground hover:bg-muted">
          Back to Experiments
        </button>
        <button className="flex-1 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground hover:bg-primary/90">
          Apply Patch to Production
        </button>
      </div>
    </div>
  );
}
