"use client";

import { Check } from "lucide-react";
import { useState } from "react";

export default function BillingPage() {
  const [selectedPlan, setSelectedPlan] = useState<"starter" | "professional" | "enterprise">(
    "starter",
  );

  const plans = [
    {
      id: "starter" as const,
      name: "Starter",
      description: "For individuals and small teams",
      price: 29,
      period: "month",
      spansIncluded: 100_000,
      features: [
        "Up to 100K spans/month",
        "3 projects",
        "5 API keys",
        "30-day data retention",
        "Community support",
        "Basic detectors (D1-D4)",
      ],
      cta: "Start Free Trial",
    },
    {
      id: "professional" as const,
      name: "Professional",
      description: "For growing teams and large agents",
      price: 99,
      period: "month",
      spansIncluded: 1_000_000,
      features: [
        "Up to 1M spans/month",
        "50 projects",
        "50 API keys",
        "90-day data retention",
        "Email support",
        "All 8 detectors",
        "Replay Lab",
        "Custom integrations",
      ],
      cta: "Upgrade to Pro",
      highlighted: true,
    },
    {
      id: "enterprise" as const,
      name: "Enterprise",
      description: "For large-scale deployments",
      price: "Custom",
      period: "year",
      spansIncluded: 10_000_000,
      features: [
        "Up to 10M spans/month",
        "Unlimited projects & API keys",
        "180-day data retention",
        "Priority support",
        "All 8 detectors",
        "Replay Lab",
        "Custom integrations",
        "SSO / SAML",
        "SLA guarantee",
      ],
      cta: "Contact Sales",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Billing & Plans</h1>
        <p className="text-muted-foreground">
          Choose the plan that fits your team's needs. All plans include a 14-day free trial.
        </p>
      </div>

      {/* Current Plan Card */}
      <div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-6 border border-blue-200 dark:border-blue-800">
        <div className="space-y-2">
          <h2 className="font-semibold text-lg">Current Plan: Starter (Trial)</h2>
          <p className="text-sm text-muted-foreground">
            Trial ends in 11 days • 45K / 100K spans used this month
          </p>
          <div className="mt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span>Span usage</span>
              <span className="font-semibold">45%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
              <div className="bg-blue-600 h-full" style={{ width: "45%" }} />
            </div>
          </div>
        </div>
      </div>

      {/* Plans Comparison */}
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold">Choose Your Plan</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-lg border transition-all cursor-pointer ${
                selectedPlan === plan.id
                  ? "border-primary bg-muted/50 ring-2 ring-primary"
                  : "border-border hover:border-primary/50"
              } ${plan.highlighted ? "md:scale-105" : ""}`}
              onClick={() => setSelectedPlan(plan.id)}
            >
              <div className="p-6 space-y-6">
                {/* Header */}
                <div>
                  {plan.highlighted && (
                    <div className="mb-2 inline-block px-3 py-1 bg-primary/10 text-primary text-xs font-semibold rounded-full">
                      Most Popular
                    </div>
                  )}
                  <h3 className="text-xl font-bold">{plan.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{plan.description}</p>
                </div>

                {/* Price */}
                <div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold">${plan.price}</span>
                    {plan.price !== "Custom" && (
                      <span className="text-muted-foreground">/{plan.period}</span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    {plan.spansIncluded.toLocaleString()} spans included
                  </p>
                </div>

                {/* Features */}
                <ul className="space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm">
                      <Check className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span className="text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <button
                  className={`w-full rounded-lg py-2 font-semibold transition ${
                    plan.highlighted
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "border border-border hover:bg-muted"
                  }`}
                >
                  {plan.cta}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Usage & Billing */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="border border-border rounded-lg p-6 space-y-4">
          <h3 className="font-semibold text-lg">Usage This Month</h3>
          <div className="space-y-3">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Spans Ingested</p>
              <p className="text-2xl font-bold">45,234</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Estimated Cost</p>
              <p className="text-2xl font-bold">$29.00</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Current Period</p>
              <p className="text-sm">Nov 1 - Nov 30, 2026</p>
            </div>
          </div>
        </div>

        <div className="border border-border rounded-lg p-6 space-y-4">
          <h3 className="font-semibold text-lg">Billing</h3>
          <div className="space-y-3">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Next Bill Date</p>
              <p className="text-lg font-semibold">Dec 1, 2026</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Payment Method</p>
              <p className="text-sm">Visa ending in 4242</p>
            </div>
            <button className="text-primary hover:underline text-sm font-semibold">
              Manage billing →
            </button>
          </div>
        </div>
      </div>

      {/* Invoices */}
      <div className="border border-border rounded-lg p-6">
        <h3 className="font-semibold text-lg mb-4">Invoice History</h3>
        <div className="space-y-2">
          {[
            { date: "Nov 1, 2026", amount: "$0.00", status: "Trial" },
            { date: "Oct 1, 2026", amount: "$0.00", status: "Trial" },
          ].map((invoice, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
              <div>
                <p className="font-medium text-sm">{invoice.date}</p>
                <p className="text-xs text-muted-foreground">{invoice.status}</p>
              </div>
              <p className="font-semibold">{invoice.amount}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-muted rounded-lg p-6">
        <h3 className="font-semibold mb-2">Questions?</h3>
        <p className="text-sm text-muted-foreground">
          Email us at <code className="bg-background px-2 py-1 rounded">billing@leanloop.dev</code> or visit our{" "}
          <a href="/docs" className="text-primary hover:underline">
            documentation
          </a>
          .
        </p>
      </div>
    </div>
  );
}
