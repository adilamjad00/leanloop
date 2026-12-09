import { openBillingPortal, startCheckout } from "@/app/actions/billing";
import { Badge, Card, Meter } from "@/components/ui";
import { getBillingState, getProjects, getWorkspaceContext } from "@/lib/data";
import { canonicalPlanId, formatNumber, formatUsd, planLabel } from "@/lib/format";
import { ArrowUpRight, Check, CreditCard, Gauge, Sparkles } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

const PLANS = [
  {
    id: "early",
    name: "Early Adopter",
    price: "$15",
    period: "month",
    blurb: "For the first 30 customers. Price locked in.",
    spans: "100k spans / month",
    features: [
      "3 projects",
      "5 API keys",
      "30-day retention",
      "Detectors D1–D4",
      "Community support",
    ],
    highlighted: true,
  },
  {
    id: "starter",
    name: "Starter",
    price: "$29",
    period: "month",
    blurb: "For a single agent in production.",
    spans: "100k spans / month",
    features: [
      "3 projects",
      "5 API keys",
      "30-day retention",
      "Detectors D1–D4",
      "Community support",
    ],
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

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; error?: string }>;
}) {
  const params = await searchParams;
  const workspace = await getWorkspaceContext();
  const billing = workspace
    ? await getBillingState(workspace.workspaceId, workspace.spanQuotaMonthly)
    : {
        subscription: null,
        invoices: [],
        usage: { spanCount: 0, quota: 100_000, month: "" },
      };
  const usage = billing.usage;
  const projects = workspace ? await getProjects(workspace.workspaceId) : [];
  const rawPlan = billing.subscription?.planId ?? workspace?.plan ?? "free";
  const planId = canonicalPlanId(rawPlan);
  const percent = (usage.spanCount / Math.max(usage.quota, 1)) * 100;
  const currentName = planLabel(rawPlan);
  const notice =
    params.checkout === "success"
      ? {
          tone: "success" as const,
          text: "Checkout complete. Your plan updates as soon as Polar confirms the subscription.",
        }
      : params.checkout === "cancelled"
        ? {
            tone: "neutral" as const,
            text: "Checkout was cancelled. Your current plan is unchanged.",
          }
        : params.error
          ? {
              tone: "error" as const,
              text:
                params.error === "checkout"
                  ? "Checkout could not be started. Polar keys or product ids may not be configured in this environment."
                  : params.error === "portal"
                    ? "The customer portal is unavailable for this workspace."
                    : "That billing request could not be completed.",
            }
          : null;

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
        <div className="flex items-center gap-2">
          <Badge tone="brand">
            <CreditCard className="h-3 w-3" /> {currentName} plan
          </Badge>
          {billing.subscription?.planId && billing.subscription.planId !== "free" && (
            <form action={openBillingPortal}>
              <button type="submit" className="btn px-3 py-2 text-[12px]">
                Manage billing
              </button>
            </form>
          )}
        </div>
      </header>

      {notice && (
        <div
          className={`rounded-lg border px-4 py-3 text-[12px] leading-relaxed ${
            notice.tone === "success"
              ? "border-emerald/25 bg-emerald-soft text-emerald"
              : notice.tone === "error"
                ? "border-amber/25 bg-amber-soft text-amber"
                : "border-line bg-elevated text-muted-foreground"
          }`}
        >
          {notice.text}
        </div>
      )}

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

      {!billing.subscription && (
        <div className="rounded-lg border border-line bg-elevated px-4 py-3 text-[12px] leading-relaxed text-muted-foreground">
          You are on the free tier. Choose a plan to start a Polar checkout. Enterprise plans are
          handled by sales. If checkout is unavailable, Polar keys and product ids have not been
          configured in this environment.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((plan) => {
          const active = plan.id === planId;
          return (
            <Card
              key={plan.id}
              className={`relative p-5 ${plan.highlighted ? "border-brand/40 bg-gradient-to-b from-[#181630] to-panel" : ""}`}
            >
              {plan.highlighted && (
                <span className="absolute right-4 top-4 rounded-full bg-brand/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-200">
                  First 30
                </span>
              )}
              <p className="text-[13px] font-semibold text-foreground">{plan.name}</p>
              <p className="mt-1 min-h-[32px] text-[11.5px] leading-relaxed text-subtle">
                {plan.blurb}
              </p>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-[28px] font-semibold tracking-tight text-foreground">
                  {plan.price}
                </span>
                {plan.period && <span className="text-[11.5px] text-subtle">/{plan.period}</span>}
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">{plan.spans}</p>
              <ul className="mt-4 space-y-2">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-[11.5px] text-muted-foreground"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald" />
                    {feature}
                  </li>
                ))}
              </ul>
              {active ? (
                <span className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-md border border-line bg-elevated px-3 py-2 text-[12px] font-semibold text-muted-foreground">
                  Current plan
                </span>
              ) : plan.id === "enterprise" ? (
                <a
                  href={`mailto:sales@leanloop.dev?subject=${encodeURIComponent(`Upgrade to ${plan.name}`)}`}
                  className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-md border border-line bg-elevated px-3 py-2 text-[12px] font-semibold text-foreground transition-colors hover:bg-[#232327]"
                >
                  Contact sales
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              ) : (
                <form action={startCheckout} className="mt-5">
                  <input type="hidden" name="planId" value={plan.id} />
                  <button
                    type="submit"
                    className={`flex w-full items-center justify-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-semibold transition-colors ${
                      plan.highlighted
                        ? "bg-brand text-white hover:bg-brand-400"
                        : "border border-line bg-elevated text-foreground hover:bg-[#232327]"
                    }`}
                  >
                    Upgrade to {plan.name}
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </form>
              )}
            </Card>
          );
        })}
      </div>

      <Card className="p-5">
        <h2 className="text-[14px] font-semibold text-foreground">Invoices</h2>
        <p className="mt-1 text-[12px] text-subtle">
          {billing.invoices.length > 0
            ? "Invoices synced from Polar."
            : "Invoices appear here once a paid plan is active."}
        </p>
        {billing.invoices.length > 0 ? (
          <ul className="mt-4 divide-y divide-line/70">
            {billing.invoices.map((invoice) => (
              <li key={invoice.id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="text-[12.5px] font-medium tabular-nums text-foreground">
                    {formatUsd(invoice.amountUsd, { decimals: 2 })}
                    <span className="ml-2 text-[11px] font-normal uppercase tracking-wide text-subtle">
                      {invoice.status}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-subtle">
                    {invoice.createdAt.toISOString().slice(0, 10)}
                  </p>
                </div>
                {invoice.pdfUrl && (
                  <a
                    href={invoice.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11.5px] text-brand-200 hover:text-brand-100"
                  >
                    PDF
                  </a>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4 rounded-lg border border-dashed border-line px-4 py-8 text-center">
            <p className="text-[12.5px] text-muted-foreground">No invoices yet.</p>
            <Link
              href="/docs"
              className="mt-1.5 inline-block text-[11.5px] text-brand-200 hover:text-brand-100"
            >
              Read about plans and limits →
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}
