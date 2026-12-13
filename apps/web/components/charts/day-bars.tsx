"use client";

import { formatNumber, formatUsd } from "@/lib/format";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type DayBarPoint = {
  label: string;
  full: string;
  value: number;
  secondary?: number;
};

function TipShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-[#111111] px-2.5 py-2 text-[11px] shadow-pop">
      {children}
    </div>
  );
}

export function DayBars({
  points,
  color = "#7CD44D",
  height = 210,
  money = false,
  yMax,
}: {
  points: DayBarPoint[];
  color?: string;
  height?: number;
  money?: boolean;
  yMax?: number;
}) {
  const max = yMax ?? Math.max(1, ...points.map((point) => point.value));
  const top = Math.ceil(max / 4) * 4 || 4;
  const ticks = [0, top * 0.25, top * 0.5, top * 0.75, top].map((value) => Math.round(value));

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={points}
          margin={{ top: 10, right: 6, bottom: 0, left: -20 }}
          barCategoryGap="34%"
        >
          <CartesianGrid stroke="#1E1E1E" vertical={false} strokeDasharray="0" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#7A7A7A", fontSize: 10 }}
            dy={6}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#7A7A7A", fontSize: 10 }}
            width={44}
            domain={[0, top]}
            ticks={ticks}
            tickFormatter={(value: number) =>
              money ? formatUsd(value, { decimals: 0 }) : `${value}`
            }
          />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
            content={({ active, payload }) => {
              const row = payload?.[0]?.payload as DayBarPoint | undefined;
              if (!active || !row) return null;
              return (
                <TipShell>
                  <p className="text-[10.5px] text-subtle">{row.full}</p>
                  <p className="mt-1 flex items-center gap-2 tabular-nums text-foreground">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
                    {money ? formatUsd(row.value, { decimals: 2 }) : formatNumber(row.value)}
                  </p>
                </TipShell>
              );
            }}
          />
          <Bar
            dataKey="value"
            fill={color}
            radius={[3, 3, 0, 0]}
            maxBarSize={22}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StackedDayBars({
  points,
  keys,
  height = 210,
  money = false,
  yMax,
}: {
  points: Record<string, string | number>[];
  keys: { key: string; label: string; color: string }[];
  height?: number;
  money?: boolean;
  yMax?: number;
}) {
  const max =
    yMax ??
    Math.max(
      1,
      ...points.map((point) => keys.reduce((acc, item) => acc + Number(point[item.key] ?? 0), 0)),
    );
  const top = Math.ceil(max / 4) * 4 || 4;
  const ticks = [0, top * 0.25, top * 0.5, top * 0.75, top].map((value) => Math.round(value));

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={points}
          margin={{ top: 10, right: 6, bottom: 0, left: -20 }}
          barCategoryGap="34%"
        >
          <CartesianGrid stroke="#1E1E1E" vertical={false} strokeDasharray="0" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#7A7A7A", fontSize: 10 }}
            dy={6}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#7A7A7A", fontSize: 10 }}
            width={44}
            domain={[0, top]}
            ticks={ticks}
            tickFormatter={(value: number) =>
              money ? formatUsd(value, { decimals: 0 }) : `${value}`
            }
          />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
            content={({ active, payload }) => {
              const row = payload?.[0]?.payload as Record<string, string | number> | undefined;
              if (!active || !row) return null;
              return (
                <TipShell>
                  <p className="text-[10.5px] text-subtle">{row.full}</p>
                  <div className="mt-1.5 space-y-1">
                    {keys.map((item) => (
                      <p key={item.key} className="flex items-center gap-2 tabular-nums">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ background: item.color }}
                        />
                        <span className="text-subtle">{item.label}</span>
                        <span className="ml-auto pl-3 text-foreground">
                          {money
                            ? formatUsd(Number(row[item.key] ?? 0), { decimals: 2 })
                            : formatNumber(Number(row[item.key] ?? 0))}
                        </span>
                      </p>
                    ))}
                  </div>
                </TipShell>
              );
            }}
          />
          {keys.map((item, index) => (
            <Bar
              key={item.key}
              dataKey={item.key}
              stackId="stack"
              fill={item.color}
              radius={index === keys.length - 1 ? [3, 3, 0, 0] : [0, 0, 0, 0]}
              maxBarSize={22}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
