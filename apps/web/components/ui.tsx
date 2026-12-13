import { cn } from "@/lib/cn";
import { ArrowDownRight, ArrowUpRight, Info, Minus } from "lucide-react";
import type { ReactNode } from "react";

export function Card({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article";
}) {
  return (
    <Tag className={cn("rounded-xl border border-line bg-[#0D0D0D]", className)}>{children}</Tag>
  );
}

/** Small tooltip marker used beside panel titles. */
export function InfoDot({ text }: { text: string }) {
  return (
    <span
      title={text}
      aria-label={text}
      role="img"
      className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full text-[#5A5A5A] transition-colors hover:text-muted-foreground"
    >
      <Info className="h-3 w-3" strokeWidth={2} />
    </span>
  );
}

export function CardHeader({
  title,
  subtitle,
  hint,
  action,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  hint?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4 px-4 pt-4", className)}>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <h3 className="card-title">{title}</h3>
          {hint && <InfoDot text={hint} />}
        </div>
        {subtitle && <p className="card-subtitle">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function PanelTitle({
  children,
  hint,
}: {
  children: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <h3 className="card-title">{children}</h3>
      {hint}
    </div>
  );
}

/** Presentational tab group. Wrap buttons or links as children. */
export function Segmented({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("inline-flex items-center gap-0.5 rounded-lg bg-[#161616] p-0.5", className)}
    >
      {children}
    </div>
  );
}

export function Legend({
  items,
  className,
}: {
  items: { label: string; color: string }[];
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5", className)}>
      {items.map((item) => (
        <span key={item.label} className="legend-item">
          <span className="legend-dot" style={{ background: item.color }} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export function TrendPill({
  value,
  invert = false,
  suffix = "",
  precision = 1,
}: {
  value: number;
  invert?: boolean;
  suffix?: string;
  precision?: number;
}) {
  const rounded = Math.round(value * 10 ** precision) / 10 ** precision;
  const isFlat = Math.abs(rounded) < 0.05;
  const isGood = invert ? rounded < 0 : rounded > 0;
  const Icon = isFlat ? Minus : rounded > 0 ? ArrowUpRight : ArrowDownRight;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[11.5px] font-medium tabular-nums",
        isFlat ? "text-subtle" : isGood ? "text-emerald" : "text-danger",
      )}
    >
      <Icon className="h-3 w-3" strokeWidth={2.25} />
      {rounded > 0 ? "+" : ""}
      {rounded.toFixed(precision)}
      {suffix}
    </span>
  );
}

/** Small smooth line used in metric rows. */
export function Sparkline({
  values,
  className,
  width = 96,
  height = 26,
  color = "#B4A5FF",
}: {
  values: number[];
  className?: string;
  width?: number;
  height?: number;
  tone?: "brand" | "cyan" | "emerald" | "amber";
  color?: string;
}) {
  if (values.length < 2) {
    return <div className={cn("h-[26px] w-24 rounded bg-[#151515]", className)} />;
  }
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const step = width / (values.length - 1);
  const points = values.map((value, index) => {
    const x = index * step;
    const y = height - ((value - min) / span) * (height - 4) - 2;
    return [x, y] as const;
  });

  const line = points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={cn("overflow-visible", className)}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d={line} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function StatusDot({
  tone = "emerald",
  label,
}: {
  tone?: "emerald" | "amber" | "danger" | "subtle" | "brand" | "cyan";
  label?: string;
}) {
  const colors: Record<string, string> = {
    emerald: "bg-emerald",
    amber: "bg-amber",
    danger: "bg-danger",
    subtle: "bg-subtle",
    brand: "bg-brand",
    cyan: "bg-cyan",
  };
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <span className={cn("h-1.5 w-1.5 rounded-full", colors[tone])} />
      {label}
    </span>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "brand" | "emerald" | "amber" | "danger" | "cyan";
}) {
  const tones: Record<string, string> = {
    neutral: "border-line bg-[#151515] text-muted-foreground",
    brand: "border-brand/30 bg-brand/12 text-brand-200",
    emerald: "border-emerald/25 bg-emerald-soft text-emerald",
    amber: "border-amber/25 bg-amber-soft text-amber",
    danger: "border-danger/25 bg-danger-soft text-danger",
    cyan: "border-cyan/25 bg-cyan-soft text-cyan",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-line px-6 py-14 text-center">
      {icon && <div className="text-subtle">{icon}</div>}
      <div>
        <p className="text-[13.5px] font-medium text-foreground">{title}</p>
        <p className="mx-auto mt-1 max-w-md text-[12px] leading-relaxed text-subtle">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

export function Meter({
  value,
  tone = "brand",
  className,
  height = "h-1",
}: {
  value: number;
  tone?: "brand" | "emerald" | "amber" | "cyan" | "danger";
  className?: string;
  height?: string;
}) {
  const colors: Record<string, string> = {
    brand: "bg-brand",
    emerald: "bg-emerald",
    amber: "bg-amber",
    cyan: "bg-cyan",
    danger: "bg-danger",
  };
  return (
    <div className={cn("w-full overflow-hidden rounded-full bg-[#1E1E1E]", height, className)}>
      <div
        className={cn("h-full rounded-full", colors[tone])}
        style={{ width: `${Math.max(1.5, Math.min(100, value))}%` }}
      />
    </div>
  );
}
