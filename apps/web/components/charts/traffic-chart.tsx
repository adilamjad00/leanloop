"use client";

import { formatDate, formatNumber } from "@/lib/format";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Point = {
  date: string;
  traces: number;
  success: number;
  failure: number;
};

const RANGES = [
  { label: "7d", days: 7 },
  { label: "14d", days: 14 },
  { label: "30d", days: 30 },
] as const;

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value?: number; dataKey?: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((acc, item) => acc + Number(item.value ?? 0), 0);
  return (
    <div className="rounded-lg border border-line bg-[#111113] px-3 py-2 shadow-xl">
      <p className="text-[11px] font-medium text-muted-foreground">
        {formatDate(`${label}T00:00:00Z`)}
      </p>
      <p className="mt-1 text-[18px] font-semibold text-foreground">{formatNumber(total)}</p>
      <p className="text-[11px] text-subtle">agent runs</p>
      <div className="mt-2 space-y-1 border-t border-line/70 pt-2">
        {payload.map((item) => (
          <div key={item.dataKey} className="flex items-center gap-2 text-[11px]">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: item.dataKey === "success" ? "#8A7CF0" : "#33CFFF" }}
            />
            <span className="text-subtle">
              {item.dataKey === "success" ? "Completed" : "Failed"}
            </span>
            <span className="ml-auto tabular-nums text-foreground">
              {formatNumber(Number(item.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TrafficChart({ series }: { series: Point[] }) {
  const [days, setDays] = useState<(typeof RANGES)[number]["days"]>(30);
  const data = useMemo(
    () =>
      series.slice(-days).map((point) => ({
        ...point,
        label: point.date.slice(5).replace("-", "/"),
      })),
    [series, days],
  );

  const total = data.reduce((acc, point) => acc + point.traces, 0);
  const failed = data.reduce((acc, point) => acc + point.failure, 0);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-semibold text-foreground">Agent traffic</h3>
            <span className="rounded border border-line bg-elevated px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              Live
            </span>
          </div>
          <p className="mt-1 text-[12px] text-subtle">
            {formatNumber(total)} runs · {formatNumber(failed)} failed
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
          {RANGES.map((range) => (
            <button
              key={range.label}
              type="button"
              onClick={() => setDays(range.days)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                days === range.days
                  ? "bg-elevated text-foreground"
                  : "text-subtle hover:text-foreground"
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 h-[236px] w-full px-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
            <defs>
              <linearGradient id="traffic-success" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8A7CF0" stopOpacity={0.42} />
                <stop offset="100%" stopColor="#584CB4" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="traffic-failure" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#33CFFF" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#33CFFF" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#222226" strokeDasharray="2 4" vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#6B6B73", fontSize: 10 }}
              minTickGap={26}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#6B6B73", fontSize: 10 }}
              width={46}
              tickFormatter={(value: number) => (value >= 1000 ? `${value / 1000}k` : `${value}`)}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#3a3a42", strokeWidth: 1 }} />
            <Area
              type="monotone"
              dataKey="success"
              stackId="1"
              stroke="#8A7CF0"
              strokeWidth={1.6}
              fill="url(#traffic-success)"
              activeDot={{ r: 3.5, fill: "#C7BFFA", stroke: "#584CB4" }}
            />
            <Area
              type="monotone"
              dataKey="failure"
              stackId="1"
              stroke="#33CFFF"
              strokeWidth={1.4}
              fill="url(#traffic-failure)"
              activeDot={{ r: 3, fill: "#A5EBFF", stroke: "#33CFFF" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-auto flex items-center gap-4 border-t border-line/70 px-5 py-3 text-[11px] text-subtle">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-300" /> Completed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan" /> Failed
        </span>
        <span className="ml-auto">UTC · {days}-day window</span>
      </div>
    </div>
  );
}
