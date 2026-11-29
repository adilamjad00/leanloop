import Link from "next/link";
import { ArrowUpRight, Check, CreditCard, Gauge, Sparkles } from "lucide-react";
import { Badge, Card, Meter } from "@/components/ui";
import { getProjects, getUsageSummary, getWorkspaceContext } from "@/lib/data";
import { formatNumber, titleCase } from "@/lib/format";

export const dynamic = "force-dynamic";

const PLANS = [
  {
    id: "starter",
    name: "Starter",
    price: "$29",
    period: "month",
    blurb: "For a single agent in production.",
    spans: "100k spans / month",
    features: ["3 projects", "5 API keys", "30-day retention", "Detectors D1–D4", "Community support"],
  },
  {
    id: "professional",
    name: "Professional",
    price: "$99",
    period: "month",
    blurb: "For teams running several agents.",
    spans: "1M spans / month",
    features: [
      "50 projects",
      "50 API keys",
      "90-day retention",
      "All 8 detectors",
      "Replay lab",
      "Email support",
    ],
    highlighted: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Custom",
    period: "",
    blurb: "For regulated, high-volume deployments.",
    spans: "10M+ spans / month",
    features: [
      "Unlimited projects",
      "SSO / SAML",
      "180-day retention",
      "Custom detectors",
      "SLA + priority support",
      "Security review",
    ],
  },
];

export default async function BillingPage() {
  const workspace = await getWorkspaceContext();
  const usage = workspace
    ? await getUsageSummary(workspace.workspaceId, workspace.spanQuotaMonthly)
    : { spanCount: 0, quota: 100_000, month: "" };
  const projects = workspace ? await getProjects(workspace.workspaceId) : [];
  const rawPlan = workspace?.plan ?? "free";
  const planId =
    rawPlan === "pro" ? "professional" : rawPlan === "team" || rawPlan === "scale" ? "enterprise" : rawPlan;
  const percent = (usage.spanCount / Math.max(usage.quota, 1)) * 100;
  const currentName =
    planId === "free" ? "Free" : (PLANS.find((plan) => plan.id === planId)?.name ?? titleCase(rawPlan));

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">Admin</p>
          <h1 className="display-lg mt-1.5">Billing</h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Plan, usage and invoices for {workspace?.workspaceName ?? "your workspace"}.
          </p>
        </div>
        <Badge tone="brand">
          <CreditCard className="h-3 w-3" /> {currentName} plan
        </Badge>
      </header>

      <Card className="relative overflow-hidden p-5">
        <div className="pointer-events-none absolute inset-0 bg-hero-glow opacity-40" />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-subtle">Current period</p>
            <p className="mt-2 font-display text-[1.8rem] leading-none text-foreground">
              {currentName} · {usage.month || "this month"}
            </p>
            <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
              {planId === "free"
                ? "You are on the free tier. Upgrade when you need longer retention or the full detector set."
                : `Your plan includes ${formatNumber(usage.quota)} spans per month across ${projects.length} project${projects.length === 1 ? "" : "s"}.`}
            </p>
          </div>
          <div className="grid w-full max-w-sm grid-cols-2 gap-3">
            <div className="rounded-lg border border-line/70 bg-surface p-3">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.08em] text-subtle">
                <Gauge className="h-3 w-3" /> Spans used
              </div>
              <p className="mt-1.5 text-[18px] font-semibold tabular-nums text-foreground">
                {formatNumber(usage.spanCount)}
              </p>
            </div>
            <div className="rounded-lg border border-line/70 bg-surface p-3">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.08em] text-subtle">
                <Sparkles className="h-3 w-3" /> Included
              </div>
              <p className="mt-1.5 text-[18px] font-semibold tabular-nums text-foreground">
                {formatNumber(usage.quota)}
              </p>
            </div>
          </div>
        </div>

        <div className="relative mt-5">
          <div className="flex items-center justify-between text-[11px] text-subtle">
            <span>Usage against plan quota</span>
            <span className="tabular-nums">{percent.toFixed(1)}%</span>
          </div>
          <div className="mt-2">
            <Meter value={percent} tone={percent > 85 ? "amber" : "brand"} />
          </div>
        </div>
      </Card>

      <div className="rounded-lg border border-amber/25 bg-amber-soft px-4 py-3 text-[12px] leading-relaxed text-amber">
        Billing is not connected in this environment. Upgrades are handled by the LeanLoop team —
        Stripe keys and the webhook secret need to be configured before self-serve checkout works.
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {PLANS.map((plan) => {
          const active = plan.id === planId;
          return (
            <Card
              key={plan.id}
              className={`relative p-5 ${plan.highlighted ? "border-brand/40 bg-gradient-to-b from-[#181630] to-panel" : ""}`}
            >
              {plan.highlighted && (
                <span className="absolute right-4 top-4 rounded-full bg-brand/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-200">
                  Popular
                </span>
              )}
              <p className="text-[13px] font-semibold text-foreground">{plan.name}</p>
              <p className="mt-1 min-h-[32px] text-[11.5px] leading-relaxed text-subtle">{plan.blurb}</p>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-[28px] font-semibold tracking-tight text-foreground">{plan.price}</span>
                {plan.period && <span className="text-[11.5px] text-subtle">/{plan.period}</span>}
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">{plan.spans}</p>
              <ul className="mt-4 space-y-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-[11.5px] text-muted-foreground">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald" />
                    {feature}
                  </li>
                ))}
              </ul>
              <a
                href={`mailto:sales@leanloop.dev?subject=${encodeURIComponent(`Upgrade to ${plan.name}`)}`}
                className={`mt-5 flex w-full items-center justify-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-semibold transition-colors ${
                  active
                    ? "border border-line bg-elevated text-muted-foreground"
                    : plan.highlighted
                      ? "bg-brand text-white hover:bg-brand-400"
                      : "border border-line bg-elevated text-foreground hover:bg-[#232327]"
                }`}
              >
                {active ? "Current plan" : plan.id === "enterprise" ? "Contact sales" : "Request upgrade"}
                {!active && <ArrowUpRight className="h-3 w-3" />}
              </a>
            </Card>
          );
        })}
      </div>

      <Card className="p-5">
        <h2 className="text-[14px] font-semibold text-foreground">Invoices</h2>
        <p className="mt-1 text-[12px] text-subtle">
          Invoices appear here once a paid plan is active.
        </p>
        <div className="mt-4 rounded-lg border border-dashed border-line px-4 py-8 text-center">
          <p className="text-[12.5px] text-muted-foreground">No invoices yet.</p>
          <Link href="/docs" className="mt-1.5 inline-block text-[11.5px] text-brand-200 hover:text-brand-100">
            Read about plans and limits →
          </Link>
        </div>
      </Card>
    </div>
  );
}
