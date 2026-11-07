"use client";

import { TrendingDown, DollarSign, CheckCircle, AlertCircle } from "lucide-react";

interface MetricCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  trend?: "up" | "down";
  trendValue?: string;
}

function MetricCard({ label, value, subtext, icon, trend, trendValue }: MetricCardProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-bold text-foreground">{value}</p>
          {subtext && <p className="mt-1 text-sm text-muted-foreground">{subtext}</p>}
          {trend && trendValue && (
            <p
              className={`mt-2 text-sm font-medium ${
                trend === "down" ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
              }`}
            >
              {trend === "down" ? "↓" : "↑"} {trendValue} vs last week
            </p>
          )}
        </div>
        <div className="text-muted-foreground">{icon}</div>
      </div>
    </div>
  );
}

export function OverviewMetrics() {
  // TODO: Fetch real CPST data from API
  const cpstUsd = 0.042;
  const monthlySpend = 245.67;
  const successRate = 94.2;
  const avoidableSpend = 47.32;

  return (
    <div className="space-y-6">
      {/* Headline metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Cost Per Successful Task"
          value={`$${cpstUsd.toFixed(3)}`}
          subtext="Down from $0.045 last week"
          icon={<DollarSign size={32} />}
          trend="down"
          trendValue="6.7%"
        />
        <MetricCard
          label="Monthly Spend"
          value={`$${monthlySpend.toFixed(2)}`}
          subtext="Estimated based on 7-day average"
          icon={<TrendingDown size={32} />}
        />
        <MetricCard
          label="Success Rate"
          value={`${successRate}%`}
          subtext="Tasks completed successfully"
          icon={<CheckCircle size={32} />}
        />
        <MetricCard
          label="Avoidable Spend"
          value={`$${avoidableSpend.toFixed(2)}`}
          subtext="Estimated monthly if fixed"
          icon={<AlertCircle size={32} />}
        />
      </div>

      {/* CPST Trend Chart */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h3 className="mb-4 text-lg font-semibold text-foreground">CPST Trend (Last 30 Days)</h3>
        <div className="flex h-64 items-end gap-1">
          {Array.from({ length: 30 }).map((_, i) => {
            // Generate sample data
            const baseValue = 0.04;
            const variance = Math.sin(i * 0.3) * 0.01;
            const noise = Math.random() * 0.005;
            const height = Math.max(0, (baseValue + variance + noise) / 0.06);

            return (
              <div
                key={i}
                className="flex-1 rounded-sm bg-primary"
                style={{ height: `${height * 100}%`, minHeight: "2px" }}
                title={`Day ${i + 1}: $${(baseValue + variance + noise).toFixed(3)}`}
              />
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Showing estimated CPST for each day based on successful task costs
        </p>
      </div>

      {/* Breakdown by task type and model */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h3 className="mb-4 text-lg font-semibold text-foreground">Breakdown by Task Type</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Task Type</th>
                <th className="px-4 py-2 text-right font-medium text-muted-foreground">Tasks</th>
                <th className="px-4 py-2 text-right font-medium text-muted-foreground">Success Rate</th>
                <th className="px-4 py-2 text-right font-medium text-muted-foreground">Avg Cost</th>
                <th className="px-4 py-2 text-right font-medium text-muted-foreground">Total Cost</th>
              </tr>
            </thead>
            <tbody>
              {[
                { type: "search", tasks: 1245, success: 96.2, avgCost: 0.038, total: 47.32 },
                { type: "summarize", tasks: 892, success: 94.1, avgCost: 0.042, total: 37.46 },
                { type: "classify", tasks: 634, success: 92.5, avgCost: 0.035, total: 22.16 },
                { type: "generate", tasks: 456, success: 89.3, avgCost: 0.051, total: 23.25 },
              ].map((row) => (
                <tr key={row.type} className="border-b border-border hover:bg-muted/50">
                  <td className="px-4 py-3 capitalize text-foreground">{row.type}</td>
                  <td className="px-4 py-3 text-right text-foreground">{row.tasks.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-foreground">{row.success}%</td>
                  <td className="px-4 py-3 text-right text-foreground">${row.avgCost.toFixed(3)}</td>
                  <td className="px-4 py-3 text-right font-medium text-foreground">
                    ${row.total.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top findings preview */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h3 className="mb-4 text-lg font-semibold text-foreground">Top Waste Issues</h3>
        <div className="space-y-3">
          {[
            { issue: "Agent stuck in loop", savings: "$47.32/mo", count: 18 },
            { issue: "Uncached prompt prefix", savings: "$31.45/mo", count: 245 },
            { issue: "Oversized tool results", savings: "$22.18/mo", count: 89 },
          ].map((item, i) => (
            <div key={i} className="flex items-center justify-between rounded-lg border border-border/50 p-3 hover:bg-muted">
              <div>
                <p className="font-medium text-foreground">{item.issue}</p>
                <p className="text-xs text-muted-foreground">{item.count} occurrences</p>
              </div>
              <p className="font-semibold text-green-600 dark:text-green-400">{item.savings}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
