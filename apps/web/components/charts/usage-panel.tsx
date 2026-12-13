"use client";

import { DayBars, StackedDayBars } from "@/components/charts/day-bars";
import { InfoDot, Legend } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useMemo, useState } from "react";

type Point = {
  date: string;
  traces: number;
  success: number;
  failure: number;
  cost: number;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parse(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

export function UsagePanel({
  series,
  kind,
}: {
  series: Point[];
  kind: "runs" | "outcome";
}) {
  const [range, setRange] = useState<"weekly" | "monthly">("weekly");

  const data = useMemo(() => {
    const slice = series.slice(range === "weekly" ? -7 : -30);
    if (range === "weekly") {
      return slice.map((point) => {
        const date = parse(point.date);
        return {
          label: WEEKDAYS[date.getUTCDay()] ?? "",
          full: `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`,
          value: point.traces,
          success: point.success,
          failure: point.failure,
          cost: point.cost,
        };
      });
    }

    // Group 30 days into 5 weekly buckets, labelled by the week start.
    const buckets: {
      label: string;
      full: string;
      value: number;
      success: number;
      failure: number;
      cost: number;
    }[] = [];
    for (let index = 0; index < slice.length; index += 7) {
      const chunk = slice.slice(index, index + 7);
      if (chunk.length === 0) continue;
      const head = chunk[0];
      if (!head) continue;
      const start = parse(head.date);
      buckets.push({
        label: `${MONTHS[start.getUTCMonth()]} ${start.getUTCDate()}`,
        full: `Week of ${MONTHS[start.getUTCMonth()]} ${start.getUTCDate()}`,
        value: chunk.reduce((acc, point) => acc + point.traces, 0),
        success: chunk.reduce((acc, point) => acc + point.success, 0),
        failure: chunk.reduce((acc, point) => acc + point.failure, 0),
        cost: chunk.reduce((acc, point) => acc + point.cost, 0),
      });
    }
    return buckets;
  }, [series, range]);

  const totalRuns = data.reduce((acc, point) => acc + point.value, 0);

  return (
    <section className="flex h-full flex-col rounded-xl border border-line bg-[#0D0D0D]">
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pb-1 pt-4">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h2 className="card-title">
              {kind === "runs" ? "Workload balance" : "Outcome breakdown"}
            </h2>
            <InfoDot
              text={
                kind === "runs"
                  ? "Agent runs per day against the selected window."
                  : "Successful and failed runs per day."
              }
            />
          </div>
          <p className="card-subtitle">
            {kind === "runs" ? "Runs vs day of week" : "Success vs failure vs day"}
          </p>
        </div>

        <div className="inline-flex items-center gap-0.5 rounded-lg bg-[#161616] p-0.5">
          {(
            [
              { id: "weekly", label: "Weekly" },
              { id: "monthly", label: "Monthly" },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setRange(option.id)}
              className={cn(
                "inline-flex h-7 items-center rounded-md px-2.5 text-[11.5px] font-medium transition-colors",
                range === option.id
                  ? "border border-line bg-[#232323] text-foreground"
                  : "text-subtle hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-1.5 pt-2">
        {kind === "runs" ? (
          <DayBars key={range} points={data} color="#7CD44D" />
        ) : (
          <StackedDayBars
            key={range}
            points={data}
            keys={[
              { key: "success", label: "Completed", color: "#7CD44D" },
              { key: "failure", label: "Failed", color: "#EF5350" },
            ]}
          />
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Legend
          items={
            kind === "runs"
              ? [{ label: "No. of runs", color: "#7CD44D" }]
              : [
                  { label: "Completed", color: "#7CD44D" },
                  { label: "Failed", color: "#EF5350" },
                ]
          }
        />
        <span className="text-[10.5px] tabular-nums text-[#5C5C5C]">
          {totalRuns.toLocaleString("en-US")} runs · {range === "weekly" ? "7" : "30"} days
        </span>
      </div>
    </section>
  );
}
