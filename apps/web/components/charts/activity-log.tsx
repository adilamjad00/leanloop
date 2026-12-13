import { InfoDot, Legend } from "@/components/ui";
import { cn } from "@/lib/cn";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

export type ActivityDay = {
  key: string;
  weekday: string;
  dayLabel: string;
  rows: { runs: number; failures: number; spend: number };
};

const ROWS = [
  { key: "runs" as const, label: "Runs", color: "#A78BFA" },
  { key: "failures" as const, label: "Failures", color: "#EF5350" },
  { key: "spend" as const, label: "Spend", color: "#F59E0B" },
];

function dots(value: number, max: number) {
  if (value <= 0) return 0;
  return Math.max(1, Math.min(7, Math.round((value / Math.max(1, max)) * 7)));
}

export function ActivityLog({ days }: { days: ActivityDay[] }) {
  const max = {
    runs: Math.max(1, ...days.map((day) => day.rows.runs)),
    failures: Math.max(1, ...days.map((day) => day.rows.failures)),
    spend: Math.max(1, ...days.map((day) => day.rows.spend)),
  };

  const first = days[0];
  const last = days[days.length - 1];

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-[#0D0D0D]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3.5 pt-4">
        <div className="flex items-center gap-1.5">
          <h2 className="card-title">Activity Log</h2>
          <InfoDot text="Daily agent runs, failures and spend for the last 7 days." />
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex h-7 items-center gap-2 rounded-md border border-line bg-[#121212] px-2 text-[11.5px] text-muted-foreground">
            <ChevronLeft className="h-3 w-3 text-[#5C5C5C]" />
            <span className="tabular-nums">
              {first?.dayLabel} – {last?.dayLabel}
            </span>
            <ChevronRight className="h-3 w-3 text-[#5C5C5C]" />
          </div>
          <button
            type="button"
            aria-label="Pick a date range"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
          >
            <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>
        </div>
      </div>

      <div className="mx-4 overflow-hidden rounded-lg border border-line">
        <div className="grid grid-cols-[92px_repeat(7,minmax(0,1fr))] border-b border-line bg-[#101010]">
          <div className="px-2.5 py-2">
            <p className="text-[11px] font-medium text-foreground">Week 1</p>
            <p className="mt-0.5 text-[10px] text-[#5C5C5C]">
              {first?.dayLabel} – {last?.dayLabel}
            </p>
          </div>
          {days.map((day) => (
            <div key={day.key} className="border-l border-line px-2.5 py-2 tabular-nums">
              <p className="text-[11px] font-medium text-foreground">{day.dayLabel}</p>
              <p className="mt-0.5 text-[10px] text-[#5C5C5C]">{day.weekday}</p>
            </div>
          ))}
        </div>

        {ROWS.map((row) => (
          <div
            key={row.key}
            className={cn(
              "grid grid-cols-[92px_repeat(7,minmax(0,1fr))] border-b border-line/70 last:border-b-0",
            )}
          >
            <div className="flex items-center justify-between px-2.5 py-2.5">
              <span className="text-[11px] text-muted-foreground">{row.label}</span>
              <span className="text-[10.5px] tabular-nums text-[#5C5C5C]">
                {row.key === "spend"
                  ? `$${Math.round(days.reduce((acc, day) => acc + day.rows.spend, 0))}`
                  : days.reduce((acc, day) => acc + day.rows[row.key], 0)}
              </span>
            </div>
            {days.map((day) => {
              const count = dots(day.rows[row.key], max[row.key]);
              return (
                <div key={day.key} className="flex items-center border-l border-line px-2.5 py-2.5">
                  <div className="flex flex-wrap gap-[3px]">
                    {Array.from({ length: count }, (_, dot) => `${day.key}-${row.key}-${dot}`).map(
                      (id) => (
                        <span
                          key={id}
                          className="h-[5px] w-[5px] rounded-full"
                          style={{ background: row.color }}
                        />
                      ),
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="px-4 py-3">
        <Legend items={ROWS.map((row) => ({ label: row.label, color: row.color }))} />
      </div>
    </section>
  );
}
