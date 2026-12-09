import { cn } from "@/lib/cn";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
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
    <Tag className={cn("rounded-xl border border-line/80 bg-panel", className)}>{children}</Tag>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4 px-5 pt-5", className)}>
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-foreground">{title}</h3>
        {subtitle && <p className="mt-1 text-[12px] text-subtle">{subtitle}</p>}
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
    <div className="flex items-center gap-2">
      <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-foreground">{children}</h3>
      {hint}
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
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
        isFlat
          ? "bg-elevated text-muted-foreground"
          : isGood
            ? "bg-emerald-soft text-emerald"
            : "bg-danger-soft text-danger",
      )}
    >
      <Icon className="h-3 w-3" strokeWidth={2.5} />
      {rounded > 0 ? "+" : ""}
      {rounded.toFixed(precision)}
      {suffix}
    </span>
  );
}

export function Sparkline({
  values,
  className,
  width = 128,
  height = 36,
  tone = "brand",
}: {
  values: number[];
  className?: string;
  width?: number;
  height?: number;
  tone?: "brand" | "cyan" | "emerald" | "amber";
}) {
  if (values.length < 2) {
    return <div className={cn("h-9 w-32 rounded bg-elevated/40", className)} />;
  }
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const step = width / (values.length - 1);
  const points = values.map((value, index) => {
    const x = index * step;
    const y = height - ((value - min) / span) * (height - 6) - 3;
    return [x, y] as const;
  });

  const line = points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  const colors: Record<string, string> = {
    brand: "#7668CC",
    cyan: "#33CFFF",
    emerald: "#1FC16B",
    amber: "#FB9937",
  };
  const stroke = colors[tone];
  const gradientId = `spark-${tone}`;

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
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path d={line} fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function StatusDot({
  tone = "emerald",
}: { tone?: "emerald" | "amber" | "danger" | "subtle" }) {
  const colors: Record<string, string> = {
    emerald: "bg-emerald",
    amber: "bg-amber",
    danger: "bg-danger",
    subtle: "bg-subtle",
  };
  return <span className={cn("h-1.5 w-1.5 rounded-full", colors[tone])} />;
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "brand" | "emerald" | "amber" | "danger" | "cyan";
}) {
  const tones: Record<string, string> = {
    neutral: "border-line bg-elevated text-muted-foreground",
    brand: "border-brand/40 bg-brand/15 text-brand-200",
    emerald: "border-emerald/30 bg-emerald-soft text-emerald",
    amber: "border-amber/30 bg-amber-soft text-amber",
    danger: "border-danger/30 bg-danger-soft text-danger",
    cyan: "border-cyan/30 bg-cyan-soft text-cyan",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium",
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
        <p className="text-[14px] font-medium text-foreground">{title}</p>
        <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-subtle">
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
}: { value: number; tone?: "brand" | "emerald" | "amber" }) {
  const colors: Record<string, string> = {
    brand: "bg-brand",
    emerald: "bg-emerald",
    amber: "bg-amber",
  };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
      <div
        className={cn("h-full rounded-full", colors[tone])}
        style={{ width: `${Math.max(2, Math.min(100, value))}%` }}
      />
    </div>
  );
}
