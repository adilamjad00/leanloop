import { Brand } from "@/components/brand";
import { Badge } from "@/components/ui";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Check,
  Database,
  Gauge,
  GitCompare,
  Layers,
  ShieldCheck,
  Sparkles,
  Terminal,
  TrendingDown,
  Zap,
} from "lucide-react";
import Link from "next/link";

const AGENT_TRAFFIC_BARS = [
  38, 44, 41, 52, 49, 58, 54, 62, 57, 66, 61, 70, 65, 74, 69, 78, 72, 81, 76, 84, 79, 88, 82, 90,
  85, 93, 88, 96, 91, 100,
].map((height, index) => ({ id: `traffic-${index}`, height }));

const DETECTORS = [
  {
    id: "D1",
    name: "Loops",
    copy: "Agent repeats the same step without progress.",
    tone: "text-danger",
  },
  {
    id: "D2",
    name: "Redundant calls",
    copy: "Identical read-only tool calls in one run.",
    tone: "text-amber",
  },
  {
    id: "D3",
    name: "Uncached prefix",
    copy: "Static prompts billed as fresh input every turn.",
    tone: "text-cyan",
  },
  {
    id: "D4",
    name: "Oversized model",
    copy: "A frontier model doing a small model's job.",
    tone: "text-brand-200",
  },
  {
    id: "D5",
    name: "Trajectory bloat",
    copy: "Turns and context that never change the answer.",
    tone: "text-emerald",
  },
  {
    id: "D6",
    name: "Oversized results",
    copy: "Raw HTML and JSON flooding the context window.",
    tone: "text-amber",
  },
  {
    id: "D7",
    name: "Unused tools",
    copy: "Tool definitions shipped but never called.",
    tone: "text-cyan",
  },
  {
    id: "D8",
    name: "Retry storms",
    copy: "Rate-limit retries multiplying spend.",
    tone: "text-danger",
  },
];

const STEPS = [
  {
    icon: Terminal,
    title: "Instrument once",
    copy: "Point the SDK or OTLP exporter at LeanLoop. Traces are assembled per run, not dumped as flat logs.",
  },
  {
    icon: Layers,
    title: "Get a true unit cost",
    copy: "Every span is joined to an outcome, so you see cost per successful task instead of raw spend.",
  },
  {
    icon: GitCompare,
    title: "Fix with evidence",
    copy: "Ranked findings carry the wasted tokens, the rates and a replayable fix recipe.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[560px] bg-hero-glow" />

      <header className="sticky top-0 z-40 border-b border-line/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Brand href="/" />
          <nav className="hidden items-center gap-6 text-[12.5px] text-muted-foreground md:flex">
            <a href="#product" className="transition-colors hover:text-foreground">
              Product
            </a>
            <a href="#detectors" className="transition-colors hover:text-foreground">
              Detectors
            </a>
            <a href="#how" className="transition-colors hover:text-foreground">
              How it works
            </a>
            <a href="#pricing" className="transition-colors hover:text-foreground">
              Pricing
            </a>
            <Link href="/docs" className="transition-colors hover:text-foreground">
              Docs
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/auth"
              className="hidden text-[12.5px] text-muted-foreground hover:text-foreground sm:block"
            >
              Sign in
            </Link>
            <Link href="/dashboard" className="btn-primary">
              Open dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative mx-auto max-w-6xl px-4 pb-16 pt-20 sm:px-6 sm:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <Badge tone="brand">
            <Sparkles className="h-3 w-3" /> AI cost intelligence for production agents
          </Badge>
          <h1 className="mt-5 font-display text-[3.2rem] leading-[0.98] tracking-[-0.01em] text-foreground sm:text-[4.2rem]">
            Know what every
            <br />
            <span className="text-brand-200">successful task</span> costs.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[14px] leading-relaxed text-muted-foreground">
            Raw token spend hides the truth. LeanLoop joins every agent run to its outcome, then
            shows the loops, uncached prompts and context bloat you can actually remove.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
            <Link href="/dashboard" className="btn-primary px-4 py-2.5 text-[13px]">
              Explore the live dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link href="/docs/quickstart" className="btn px-4 py-2.5 text-[13px]">
              <Terminal className="h-3.5 w-3.5" />
              Send your first trace
            </Link>
          </div>
          <p className="mt-4 text-[11px] text-subtle">
            Local demo data included · no prompt bodies stored by default
          </p>
        </div>

        {/* Product preview */}
        <div id="product" className="relative mx-auto mt-14 max-w-5xl">
          <div className="pointer-events-none absolute -inset-x-10 -top-10 bottom-0 bg-[radial-gradient(50%_60%_at_50%_0%,rgba(88,76,180,0.22),transparent_70%)]" />
          <div className="relative overflow-hidden rounded-2xl border border-line bg-[#101012] shadow-[0_50px_120px_-40px_rgba(0,0,0,0.9)]">
            <div className="flex items-center gap-2 border-b border-line/70 px-4 py-2.5">
              <span className="h-2 w-2 rounded-full bg-[#3A3A42]" />
              <span className="h-2 w-2 rounded-full bg-[#3A3A42]" />
              <span className="h-2 w-2 rounded-full bg-[#3A3A42]" />
              <span className="ml-3 rounded border border-line bg-surface px-2 py-0.5 font-mono text-[9.5px] text-subtle">
                app.leanloop.dev/dashboard
              </span>
              <span className="ml-auto text-[9.5px] uppercase tracking-[0.12em] text-subtle">
                Product preview
              </span>
            </div>

            <div className="grid grid-cols-[150px_1fr] sm:grid-cols-[180px_1fr]">
              <div className="hidden border-r border-line/70 bg-[#0C0C0E] p-3 sm:block">
                <div className="flex items-center gap-2 px-1 py-1">
                  <span className="text-foreground">
                    <svg viewBox="0 0 32 32" className="h-4 w-4" fill="none" aria-hidden="true">
                      <path d="M13.6 4 5 16l8.6 12" stroke="currentColor" strokeWidth="4" />
                      <path d="M18.4 4 27 16l-8.6 12" stroke="currentColor" strokeWidth="4" />
                    </svg>
                  </span>
                  <span className="text-[11px] font-semibold">LeanLoop</span>
                </div>
                <div className="mt-4 space-y-0.5 text-[10px]">
                  {[
                    "Dashboard",
                    "Findings",
                    "Waste report",
                    "Traces",
                    "Replay lab",
                    "Settings",
                  ].map((item, index) => (
                    <div
                      key={item}
                      className={`rounded px-2 py-1.5 ${
                        index === 0 ? "bg-elevated text-foreground" : "text-subtle"
                      }`}
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.14em] text-subtle">Overview</p>
                    <p className="mt-1 font-display text-[20px] leading-none text-foreground">
                      Good morning, Halcyon.
                    </p>
                  </div>
                  <div className="hidden gap-1.5 sm:flex">
                    <span className="rounded border border-line bg-elevated px-2 py-1 text-[9px] text-muted-foreground">
                      Share
                    </span>
                    <span className="rounded bg-brand px-2 py-1 text-[9px] font-semibold text-white">
                      Export
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  <div className="rounded-lg border border-brand/30 bg-gradient-to-br from-[#1A1838] to-[#131315] p-3">
                    <p className="text-[9px] uppercase tracking-[0.1em] text-brand-200/80">
                      Waste review
                    </p>
                    <p className="mt-1.5 font-display text-[22px] leading-none text-foreground">
                      4 issues
                    </p>
                    <p className="mt-1 text-[9.5px] text-subtle">$101.52 recoverable / mo</p>
                  </div>
                  <div className="rounded-lg border border-line bg-panel p-3">
                    <p className="text-[9px] uppercase tracking-[0.1em] text-subtle">
                      Cost / success
                    </p>
                    <p className="mt-1.5 text-[22px] font-semibold leading-none text-foreground">
                      $0.038
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[9.5px] text-emerald">
                      <TrendingDown className="h-2.5 w-2.5" /> 6.4% vs last week
                    </p>
                  </div>
                  <div className="rounded-lg border border-line bg-panel p-3">
                    <p className="text-[9px] uppercase tracking-[0.1em] text-subtle">
                      Success rate
                    </p>
                    <p className="mt-1.5 text-[22px] font-semibold leading-none text-foreground">
                      94.7%
                    </p>
                    <p className="mt-1 text-[9.5px] text-subtle">2,067 runs · 30 days</p>
                  </div>
                </div>

                <div className="mt-2 rounded-lg border border-line bg-panel p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-medium text-foreground">Agent traffic</p>
                    <span className="text-[8.5px] text-subtle">last 30 days</span>
                  </div>
                  <div className="mt-3 flex h-[74px] items-end gap-[3px]">
                    {AGENT_TRAFFIC_BARS.map((bar) => (
                      <span
                        key={bar.id}
                        className="flex-1 rounded-t-[2px] bg-gradient-to-t from-brand-700/40 to-brand-300/90"
                        style={{ height: `${bar.height}%` }}
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-2">
                  <span className="rounded border border-danger/25 bg-danger-soft px-2 py-1 text-[9px] text-danger">
                    Loop · refund_request · 19×
                  </span>
                  <span className="rounded border border-cyan/25 bg-cyan-soft px-2 py-1 text-[9px] text-cyan">
                    Uncached prefix · 1,284×
                  </span>
                  <span className="rounded border border-line bg-elevated px-2 py-1 text-[9px] text-muted-foreground">
                    Oversized tool result · 212×
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Definition strip */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-4 rounded-2xl border border-line bg-panel p-6 sm:grid-cols-[1.2fr_1fr] sm:p-8">
          <div>
            <p className="section-label">The metric that matters</p>
            <h2 className="mt-3 font-display text-[2rem] leading-tight text-foreground">
              Cost per successful task
            </h2>
            <p className="mt-3 max-w-md text-[13px] leading-relaxed text-muted-foreground">
              Cheap failures are the most expensive thing an agent can produce. CPST divides total
              spend by tasks that actually succeeded, so a cheaper model that fails more often never
              looks like a win.
            </p>
            <Link
              href="/docs/detectors"
              className="mt-4 inline-flex items-center gap-1 text-[12px] font-medium text-brand-200 hover:text-brand-100"
            >
              Read the methodology <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="flex flex-col justify-center gap-2">
            <div className="rounded-xl border border-line bg-surface p-4">
              <div className="flex items-center justify-between text-[11px] text-subtle">
                <span>Total inference spend</span>
                <span className="font-mono text-foreground">$2,481.20</span>
              </div>
              <div className="mt-2 h-px bg-line" />
              <div className="mt-2 flex items-center justify-between text-[11px] text-subtle">
                <span>Successful tasks</span>
                <span className="font-mono text-foreground">64,207</span>
              </div>
              <div className="mt-3 rounded-lg bg-brand/15 px-3 py-2">
                <p className="text-[9.5px] uppercase tracking-[0.1em] text-brand-200">CPST</p>
                <p className="mt-0.5 text-[22px] font-semibold tabular-nums text-foreground">
                  $0.0386
                </p>
              </div>
            </div>
            <p className="px-1 text-[10.5px] text-subtle">
              Example calculation · your dashboard uses provider-reported usage.
            </p>
          </div>
        </div>
      </section>

      {/* Detectors */}
      <section id="detectors" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="section-label">Detection</p>
            <h2 className="mt-2 font-display text-[2.15rem] leading-tight text-foreground">
              Eight ways agents waste money.
            </h2>
            <p className="mt-2 max-w-lg text-[13px] leading-relaxed text-muted-foreground">
              Every detector runs on assembled traces, attaches span-level evidence and estimates
              savings from your actual provider rates.
            </p>
          </div>
          <Badge tone="emerald">
            <ShieldCheck className="h-3 w-3" /> Evidence in every finding
          </Badge>
        </div>

        <div className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {DETECTORS.map((detector) => (
            <div
              key={detector.id}
              className="group rounded-xl border border-line/80 bg-panel p-4 transition-colors hover:border-line hover:bg-elevated/40"
            >
              <div className="flex items-center justify-between">
                <span className={`font-mono text-[10px] font-semibold ${detector.tone}`}>
                  {detector.id}
                </span>
                <Zap className="h-3 w-3 text-subtle opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
              <p className="mt-2 text-[12.5px] font-medium text-foreground">{detector.name}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-subtle">{detector.copy}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-line bg-panel p-6 sm:p-9">
          <p className="section-label">How it works</p>
          <h2 className="mt-2 font-display text-[2.15rem] leading-tight text-foreground">
            From raw spans to a verified fix.
          </h2>

          <div className="mt-7 grid gap-6 lg:grid-cols-2">
            <div className="space-y-5">
              {STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="flex gap-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-brand-200">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[12.5px] font-semibold text-foreground">
                        <span className="mr-2 font-mono text-[10px] text-subtle">0{index + 1}</span>
                        {step.title}
                      </p>
                      <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                        {step.copy}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="overflow-hidden rounded-xl border border-line bg-[#0B0B0D]">
              <div className="flex items-center gap-2 border-b border-line/70 px-3.5 py-2">
                <Terminal className="h-3 w-3 text-subtle" />
                <span className="font-mono text-[10px] text-subtle">terminal</span>
                <span className="ml-auto rounded border border-emerald/25 bg-emerald-soft px-1.5 py-0.5 text-[8.5px] text-emerald">
                  exit 0
                </span>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-[10.5px] leading-[1.8] text-[#A9A9B4]">
                <code>{`$ npm install @leanloop/sdk
$ export LEANLOOP_API_KEY=ll_live_…

# wrap your agent once
const run = await leanloop.trace({
  taskType: "refund_request",
  agent: "atlas",
  run: async () => refundAgent.invoke(input),
});

$ leanloop audit runs.jsonl

  D1_LOOP             19 runs    $47.32/mo
  D3_UNCACHED_PREFIX  1,284 turns $31.45/mo
  D6_OVERSIZED_RESULT 212 calls   $22.18/mo

  CPST  $0.0441 → $0.0386  (−12.5%)`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Replay + governance */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-3 lg:grid-cols-3">
          <div className="rounded-xl border border-line bg-panel p-6 lg:col-span-2">
            <div className="flex items-center gap-2 text-brand-200">
              <GitCompare className="h-4 w-4" />
              <p className="text-[10.5px] uppercase tracking-[0.12em]">Replay lab</p>
            </div>
            <h3 className="mt-3 font-display text-[1.8rem] leading-tight text-foreground">
              Prove the fix before you ship it.
            </h3>
            <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed text-muted-foreground">
              Re-run a sample of real traces with the candidate change. Compare cost, latency and
              judged answer quality, with a non-inferiority margin you control. Production tools are
              never called.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-2.5">
              {[
                { label: "Original", value: "$2.45", tone: "text-foreground" },
                { label: "Candidate", value: "$0.89", tone: "text-foreground" },
                { label: "Delta", value: "−63.7%", tone: "text-emerald" },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-line bg-surface p-3">
                  <p className="text-[9.5px] uppercase tracking-[0.1em] text-subtle">
                    {item.label}
                  </p>
                  <p className={`mt-1 text-[18px] font-semibold tabular-nums ${item.tone}`}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-5 rounded-xl border border-line bg-panel p-6">
            <div>
              <div className="flex items-center gap-2 text-emerald">
                <ShieldCheck className="h-4 w-4" />
                <p className="text-[10.5px] uppercase tracking-[0.12em]">Private by default</p>
              </div>
              <h3 className="mt-3 font-display text-[1.55rem] leading-tight text-foreground">
                Hashes, not prompt bodies.
              </h3>
              <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
                Payload modes let you store only hashes, truncated previews or full bodies per
                project. Redaction and retention are enforced at ingest.
              </p>
            </div>
            <div className="space-y-1.5">
              {["Hash-only payloads", "Per-project retention", "SSRF-guarded imports"].map(
                (item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2 text-[11px] text-muted-foreground"
                  >
                    <Check className="h-3 w-3 text-emerald" /> {item}
                  </div>
                ),
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="text-center">
          <p className="section-label">Pricing</p>
          <h2 className="mt-2 font-display text-[2.15rem] text-foreground">
            Start on the free tier.
          </h2>
          <p className="mt-2 text-[12.5px] text-muted-foreground">
            Upgrade when retention and replay matter. No credit card for the trial.
          </p>
        </div>

        <div className="mt-7 grid gap-3 md:grid-cols-3">
          {[
            {
              name: "Starter",
              price: "$29",
              spans: "100k spans / mo",
              features: ["3 projects", "D1–D4 detectors", "30-day retention"],
            },
            {
              name: "Professional",
              price: "$99",
              spans: "1M spans / mo",
              features: ["50 projects", "All 8 detectors", "Replay lab", "90-day retention"],
              highlighted: true,
            },
            {
              name: "Enterprise",
              price: "Custom",
              spans: "10M+ spans / mo",
              features: ["SSO / SAML", "Custom detectors", "SLA + security review"],
            },
          ].map((plan) => (
            <div
              key={plan.name}
              className={`relative rounded-xl border p-5 ${
                plan.highlighted
                  ? "border-brand/40 bg-gradient-to-b from-[#191733] to-panel"
                  : "border-line bg-panel"
              }`}
            >
              {plan.highlighted && (
                <span className="absolute right-4 top-4 rounded-full bg-brand/20 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-brand-200">
                  Popular
                </span>
              )}
              <p className="text-[13px] font-semibold text-foreground">{plan.name}</p>
              <p className="mt-2 text-[28px] font-semibold tracking-tight text-foreground">
                {plan.price}
                {plan.price !== "Custom" && (
                  <span className="text-[11px] font-normal text-subtle">/mo</span>
                )}
              </p>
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
              <Link
                href="/dashboard"
                className={`mt-5 flex w-full items-center justify-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-semibold ${
                  plan.highlighted
                    ? "bg-brand text-white hover:bg-brand-400"
                    : "border border-line bg-elevated text-foreground hover:bg-[#232327]"
                }`}
              >
                {plan.name === "Enterprise" ? "Talk to us" : "Start free"}
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-[#1A1835] via-[#121218] to-[#0D0D0F] px-6 py-14 text-center">
          <div className="pointer-events-none absolute inset-0 bg-hero-glow" />
          <div className="relative">
            <Activity className="mx-auto h-6 w-6 text-brand-200" />
            <h2 className="mt-4 font-display text-[2.4rem] leading-tight text-foreground">
              Your agents are telling you where the money goes.
            </h2>
            <p className="mx-auto mt-2 max-w-md text-[13px] text-muted-foreground">
              Start with the demo workspace, then point the SDK at your own. The first finding
              usually lands within one run.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link href="/dashboard" className="btn-primary px-4 py-2.5">
                <Gauge className="h-3.5 w-3.5" />
                Open dashboard
              </Link>
              <Link href="/docs/quickstart" className="btn px-4 py-2.5">
                <Database className="h-3.5 w-3.5" />
                Integration guide
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-line/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-[11.5px] text-subtle sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Brand href="/" />
            <span className="text-line">·</span>
            <span>AI cost intelligence</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/docs" className="hover:text-muted-foreground">
              Docs
            </Link>
            <Link href="/docs/security" className="hover:text-muted-foreground">
              Security
            </Link>
            <Link href="/docs/privacy" className="hover:text-muted-foreground">
              Privacy
            </Link>
            <span>© 2026 LeanLoop</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
