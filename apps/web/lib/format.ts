export function formatUsd(value: number, options: { compact?: boolean; decimals?: number } = {}) {
  const { compact = false, decimals } = options;
  if (compact && Math.abs(value) >= 1_000) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  }
  const fractionDigits = decimals ?? (Math.abs(value) < 1 ? 4 : 2);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatNumber(value: number, compact = false) {
  return new Intl.NumberFormat("en-US", {
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 0,
  }).format(value);
}

export function formatPercent(value: number, decimals = 1) {
  return `${value.toFixed(decimals)}%`;
}

export function formatDuration(ms: number) {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes < 60) return `${minutes}m ${String(rest).padStart(2, "0")}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${String(minutes % 60).padStart(2, "0")}m`;
}

export function formatRelative(date: Date | string) {
  const value = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - value.getTime();
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return value.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatDate(date: Date | string) {
  const value = typeof date === "string" ? new Date(date) : date;
  return value.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatTime(date: Date | string) {
  const value = typeof date === "string" ? new Date(date) : date;
  return value.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

export function titleCase(value: string) {
  return value.replace(/[_-]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

const PLAN_LABELS: Record<string, string> = {
  free: "Free",
  early: "Early Adopter",
  starter: "Starter",
  pro: "Professional",
  professional: "Professional",
  team: "Enterprise",
  scale: "Enterprise",
  enterprise: "Enterprise",
};

/** Legacy workspace plan ids (pro, team, scale) map onto the billing catalog. */
export function canonicalPlanId(plan: string) {
  if (plan === "early") return "early";
  if (plan === "starter") return "starter";
  if (plan === "pro" || plan === "professional") return "professional";
  if (plan === "team" || plan === "scale" || plan === "enterprise") return "enterprise";
  return "free";
}

export function planLabel(plan: string) {
  return PLAN_LABELS[plan] ?? titleCase(plan);
}

export function detectorLabel(id: string) {
  const map: Record<string, string> = {
    D1_LOOP: "Loop",
    D2_REDUNDANT_TOOL_CALL: "Redundant call",
    D3_UNCACHED_PREFIX: "Uncached prefix",
    D4_OVERSIZED_MODEL: "Oversized model",
    D5_TRAJECTORY_BLOAT: "Trajectory bloat",
    D6_OVERSIZED_TOOL_RESULT: "Oversized result",
    D7_UNUSED_TOOL_DEFS: "Unused tools",
    D8_RETRY_STORM: "Retry storm",
  };
  return map[id] ?? id;
}
