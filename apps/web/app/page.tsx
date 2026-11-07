"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Zap, TrendingDown, BarChart3, Code2 } from "lucide-react";

export default function Home() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-border/50 backdrop-blur-sm bg-background/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="font-bold text-xl text-foreground">LeanLoop</div>
          <div className="flex items-center gap-6">
            <a href="/docs" className="text-sm text-muted-foreground hover:text-foreground transition">
              Docs
            </a>
            <button
              onClick={() => router.push("/dashboard")}
              className="text-sm text-primary hover:text-primary/80 transition font-medium"
            >
              Sign In
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-24 space-y-8">
        <div className="space-y-6 text-center">
          <h1 className="text-5xl sm:text-6xl font-bold leading-tight">
            Find and fix waste in AI agents
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            LeanLoop detects loops, redundancy, uncached prompts, and context bloat—saving you 20-30% on AI
            infrastructure costs.
          </p>
          <div className="flex items-center justify-center gap-4 pt-4">
            <button
              onClick={() => router.push("/dashboard")}
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-lg font-semibold hover:bg-primary/90 transition"
            >
              Start Free Trial <ArrowRight size={18} />
            </button>
            <a
              href="#cli"
              className="inline-flex items-center gap-2 border border-border px-6 py-3 rounded-lg font-semibold hover:bg-muted transition"
            >
              Try CLI
            </a>
          </div>
        </div>

        {/* Key Metric */}
        <div className="bg-muted rounded-lg border border-border p-8 text-center space-y-2">
          <p className="text-sm text-muted-foreground font-medium">COST PER SUCCESSFUL TASK (CPST)</p>
          <p className="text-3xl font-bold">Measure what matters</p>
          <p className="text-muted-foreground">
            Not just raw cost—the metric that combines efficiency with outcome quality
          </p>
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-24 space-y-12">
        <div className="text-center space-y-2 mb-12">
          <h2 className="text-3xl font-bold">8 Waste Detectors</h2>
          <p className="text-muted-foreground">Pinpoint inefficiency with surgical precision</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { icon: Zap, title: "Loops", desc: "Agent repeating same steps (54% savings)" },
            { icon: TrendingDown, title: "Redundancy", desc: "Same tool called multiple times (40% savings)" },
            { icon: BarChart3, title: "Context Bloat", desc: "Oversized context windows (28% savings)" },
            { icon: Code2, title: "Prompt Caching", desc: "Repeated prefixes sent each time (40% savings)" },
          ].map((feature, i) => {
            const Icon = feature.icon;
            return (
              <div key={i} className="border border-border rounded-lg p-6 space-y-3 hover:border-primary/50 transition">
                <Icon className="w-6 h-6 text-primary" />
                <h3 className="font-semibold text-lg">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CLI Section */}
      <section id="cli" className="max-w-6xl mx-auto px-4 sm:px-6 py-24 space-y-12">
        <div className="text-center space-y-2 mb-12">
          <h2 className="text-3xl font-bold">One-Liner CLI</h2>
          <p className="text-muted-foreground">Audit your traces in seconds</p>
        </div>

        <div className="bg-muted rounded-lg p-8 font-mono text-sm space-y-2 overflow-x-auto">
          <div className="text-green-600">$ npm install -g leanloop</div>
          <div className="text-green-600">$ leanloop audit traces.jsonl</div>
          <div className="text-foreground/60 whitespace-pre-wrap">
{`Findings:
  D1_LOOP            245 occurrences   +$12,450/mo
  D3_UNCACHED        189 occurrences    +$8,200/mo
  D4_OVERSIZED       156 occurrences    +$4,800/mo

Avg CPST: $0.42 → $0.32/task (23% ↓)`}
          </div>
        </div>

        <div className="flex items-center justify-center">
          <Link href="/docs/quickstart" className="inline-flex items-center gap-2 text-primary hover:underline font-semibold">
            Read Quickstart <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-24 space-y-12">
        <div className="text-center space-y-2 mb-12">
          <h2 className="text-3xl font-bold">Simple Pricing</h2>
          <p className="text-muted-foreground">14-day free trial. No credit card.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { name: "Starter", price: 29, spans: "100K", features: ["3 projects", "30-day retention"] },
            { name: "Pro", price: 99, spans: "1M", features: ["50 projects", "Replay Lab", "All 8 detectors"], highlighted: true },
            { name: "Enterprise", price: "Custom", spans: "10M+", features: ["Unlimited", "Priority support", "SSO"] },
          ].map((plan) => (
            <div
              key={plan.name}
              className={`rounded-lg p-6 space-y-4 border ${
                plan.highlighted ? "border-primary bg-muted/50 ring-2 ring-primary/20 scale-105" : "border-border"
              }`}
            >
              {plan.highlighted && <div className="text-primary text-xs font-semibold">RECOMMENDED</div>}
              <h3 className="font-bold text-lg">{plan.name}</h3>
              <div className="text-3xl font-bold">${plan.price}</div>
              <p className="text-sm text-muted-foreground">{plan.spans} spans/month</p>
              <ul className="space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="text-sm text-muted-foreground">✓ {f}</li>
                ))}
              </ul>
              <button
                onClick={() => router.push("/dashboard")}
                className={`w-full py-2 rounded font-semibold transition ${
                  plan.highlighted ? "bg-primary text-primary-foreground" : "border border-border hover:bg-muted"
                }`}
              >
                Get Started
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-24 text-center space-y-6">
        <h2 className="text-4xl font-bold">Ready to cut costs?</h2>
        <button
          onClick={() => router.push("/dashboard")}
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-8 py-4 rounded-lg font-semibold hover:bg-primary/90 transition text-lg"
        >
          Launch Dashboard <ArrowRight size={20} />
        </button>
      </section>

      {/* Footer */}
      <footer className="border-t border-border mt-24 bg-muted/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 text-center text-sm text-muted-foreground">
          <p>© 2026 LeanLoop • <a href="/docs/privacy" className="hover:text-foreground">Privacy</a> • <a href="/docs/security" className="hover:text-foreground">Security</a></p>
        </div>
      </footer>
    </div>
  );
}
