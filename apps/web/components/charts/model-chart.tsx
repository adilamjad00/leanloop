"use client";

import type { ModelRow } from "@/lib/data";
import { formatNumber, formatUsd } from "@/lib/format";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const BAR_COLORS = ["#7668CC", "#33CFFF", "#FB9937", "#1FC16B", "#584CB4", "#9489DD"];

function ModelTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload?: ModelRow }[];
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-lg border border-line bg-[#111113] px-3 py-2 shadow-xl">
      <p className="text-[12px] font-medium text-foreground">{row.model}</p>
      <div className="mt-1.5 space-y-1 text-[11px]">
        <div className="flex items-center gap-4">
          <span className="text-subtle">Spend</span>
          <span className="ml-auto tabular-nums text-foreground">
            {formatUsd(row.cost, { decimals: 2 })}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-subtle">Calls</span>
          <span className="ml-auto tabular-nums text-foreground">{formatNumber(row.calls)}</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-subtle">Error rate</span>
          <span className="ml-auto tabular-nums text-foreground">{row.errorRate.toFixed(2)}%</span>
        </div>
      </div>
    </div>
  );
}

export function ModelChart({ models }: { models: ModelRow[] }) {
  const data = models.map((model) => ({
    ...model,
    short: model.model
      .replace(/^claude-/, "")
      .replace(/-20\d+$/, "")
      .slice(0, 12),
  }));

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h3 className="text-[15px] font-semibold text-foreground">Model performance</h3>
          <p className="mt-1 text-[12px] text-subtle">
            Spend and reliability by model · last 30 days
          </p>
        </div>
        <span className="rounded-md border border-line bg-elevated px-2 py-1 text-[11px] text-muted-foreground">
          All models
        </span>
      </div>

      <div className="mt-4 h-[212px] w-full px-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -20 }}>
            <XAxis
              dataKey="short"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#6B6B73", fontSize: 10 }}
              interval={0}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#6B6B73", fontSize: 10 }}
              width={50}
              tickFormatter={(value: number) => formatUsd(value, { compact: true, decimals: 0 })}
            />
            <Tooltip content={<ModelTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            <Bar dataKey="cost" radius={[5, 5, 2, 2]} maxBarSize={38}>
              {data.map((entry, index) => (
                <Cell
                  key={entry.model}
                  fill={BAR_COLORS[index % BAR_COLORS.length]}
                  fillOpacity={0.85}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-auto space-y-2 border-t border-line/70 px-5 py-3">
        {data.slice(0, 3).map((model, index) => (
          <div key={model.model} className="flex items-center gap-3 text-[11px]">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: BAR_COLORS[index % BAR_COLORS.length] }}
            />
            <span className="truncate text-muted-foreground">{model.model}</span>
            <span className="ml-auto tabular-nums text-subtle">
              {(100 - model.errorRate).toFixed(2)}% ok
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
