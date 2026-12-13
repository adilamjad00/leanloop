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
} from "lucide-react";
import Link from "next/link";

const PREVIEW_DAYS = [
  { id: "mon", label: "M", runs: 4, spend: 2 },
  { id: "tue", label: "T", runs: 3, spend: 1 },
  { id: "wed", label: "W", runs: 4, spend: 2 },
  { id: "thu", label: "T", runs: 2, spend: 0 },
  { id: "fri", label: "F", runs: 3, spend: 2 },
  { id: "sat", label: "S", runs: 0, spend: 0 },
  { id: "sun", label: "S", runs: 0, spend: 0 },
];

const PREVIEW_BARS = [42, 68, 52, 44, 74, 22, 8].map((height, index) => ({
  id: `run-${index}`,
  height,
}));

const STACKS = [
  [42, 18, 12, 8],
  [46, 22, 14, 9],
  [38, 16, 10, 6],
  [52, 24, 16, 10],
  [44, 18, 12, 8],
  [48, 22, 14, 9],
  [30, 12, 8, 5],
].map((values, index) => ({ id: `stack-${index}`, values }));

const DETECTORS = [
  {
    id: "D1",
    name: "Loops",
    copy: "Agent repeats the same step without progress.",
    color: "#EF5350",
  },
  {
    id: "D2",
    name: "Redundant calls",
    copy: "Identical read-only tool calls in one run.",
    color: "#F59E0B",
  },
  {
    id: "D3",
    name: "Uncached prefix",
    copy: "Static prompts billed as fresh input every turn.",
    color: "#3B82F6",
  },
  {
    id: "D4",
    name: "Oversized model",
    copy: "A frontier model doing a small model's job.",
    color: "#A78BFA",
  },
  {
    id: "D5",
    name: "Trajectory bloat",
    copy: "Turns and context that never change the answer.",
    color: "#7CD44D",
  },
  {
    id: "D6",
    name: "Oversized results",
    copy: "Raw HTML and JSON flooding the context window.",
    color: "#F59E0B",
  },
  {
    id: "D7",
    name: "Unused tools",
    copy: "Tool definitions shipped but never called.",
    color: "#3B82F6",
  },
  {
    id: "D8",
    name: "Retry storms",
    copy: "Rate-limit retries multiplying spend.",
    color: "#EF5350",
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
    copy: "Ranked findings explain wasted tokens, estimated costs, and what to change.",
  },
];

const PLANS = [
  {
    name: "Early Adopter",
    price: "$15",
    cadence: "/mo",
    spans: "100k spans / mo",
    features: ["First 30 customers", "3 projects", "D1–D4 detectors", "30-day retention"],
    badge: "First 30",
    highlighted: false,
  },
  {
    name: "Starter",
    price: "$29",
    cadence: "/mo",
    spans: "100k spans / mo",
    features: ["3 projects", "D1–D4 detectors", "30-day retention"],
    highlighted: false,
  },
  {
    name: "Professional",
    price: "$99",
    cadence: "/mo",
    spans: "1M spans / mo",
    features: ["50 projects", "All 8 detectors", "90-day retention"],
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    cadence: "",
    spans: "10M+ spans / mo",
    features: ["SSO / SAML", "Custom detectors", "SLA + security review"],
    highlighted: false,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[520px] bg-hero-glow" />

      <header className="sticky top-0 z-40 border-b border-line bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Brand href="/" />
          <nav className="hidden items-center gap-5 text-[12px] text-muted-foreground md:flex">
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
              className="hidden text-[12px] text-muted-foreground transition-colors hover:text-foreground sm:block"
            >
              Sign in
            </Link>
            <Link href="/dashboard" className="btn-primary">
              Open dashboard
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative mx-auto max-w-6xl px-4 pb-14 pt-16 sm:px-6 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="chip">
            <Sparkles className="h-3 w-3 text-[#A78BFA]" /> AI cost intelligence for production
            agents
          </span>
          <h1 className="mt-5 text-[2.35rem] font-medium leading-[1.04] tracking-[-0.04em] text-foreground sm:text-[3.1rem]">
            Know what every
            <br />
            <span className="text-[#A78BFA]">successful task</span> costs.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
            Raw token spend hides the truth. LeanLoop joins every agent run to its outcome, then
            shows the loops, uncached prompts and context bloat you can remove.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <Link href="/dashboard" className="btn-primary h-9 px-3.5">
              Explore the live dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link href="/docs/quickstart" className="btn h-9 px-3.5">
              <Terminal className="h-3.5 w-3.5" />
              Send your first trace
            </Link>
          </div>
          <p className="mt-3.5 text-[10.5px] text-[#5C5C5C]">
            Local demo data included · no prompt bodies stored by default
          </p>
        </div>

        {/* Product preview */}
        <div id="product" className="relative mx-auto mt-12 max-w-5xl">
          <div className="absolute -inset-x-6 -top-6 bottom-0 rounded-2xl bg-[radial-gradient(50%_60%_at_50%_0%,rgba(124,92,252,0.12),transparent_70%)]" />
          <div className="relative overflow-hidden rounded-xl border border-line bg-[#0B0B0B] shadow-[0_40px_100px_-46px_rgba(0,0,0,0.95)]">
            <div className="flex items-center gap-2 border-b border-line px-3 py-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2E2E2E]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#2E2E2E]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#2E2E2E]" />
              <span className="ml-2 rounded border border-line bg-[#111111] px-1.5 py-0.5 font-mono text-[9px] text-[#5C5C5C]">
                leanloop7.vercel.app/dashboard
              </span>
              <span className="ml-auto text-[9px] uppercase tracking-[0.12em] text-[#4E4E4E]">
                Product preview
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[168px_1fr]">
              <div className="hidden border-r border-line bg-[#080808] p-2 sm:block">
                <div className="flex items-center gap-1.5 px-1 py-1.5">
                  <svg
                    viewBox="0 0 32 32"
                    className="h-3.5 w-3.5 text-foreground"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path d="M13.6 4 5 16l8.6 12" stroke="currentColor" strokeWidth="4" />
                    <path d="M18.4 4 27 16l-8.6 12" stroke="currentColor" strokeWidth="4" />
                  </svg>
                  <span className="text-[10px] font-medium">LeanLoop</span>
                </div>
                <div className="mt-2 space-y-px">
                  {["Home", "Findings", "Traces", "Replays", "Report"].map((item, index) => (
                    <div
                      key={item}
                      className={`flex items-center gap-1.5 rounded px-1.5 py-1 text-[9.5px] ${
                        index === 0 ? "bg-[#181818] text-foreground" : "text-[#6E6E6E]"
                      }`}
                    >
                      <span className="h-1 w-1 rounded-full bg-current opacity-60" />
                      {item}
                    </div>
                  ))}
                </div>
                <p className="mt-3 px-1.5 text-[8px] uppercase tracking-[0.12em] text-[#4E4E4E]">
                  Dashboards
                </p>
                <div className="mt-1.5 space-y-px">
                  {[
                    ["Workspace", "#7C5CFC"],
                    ["Projects", "#F59E0B"],
                    ["Usage", "#3B82F6"],
                  ].map(([item, color]) => (
                    <div
                      key={item}
                      className="flex items-center gap-1.5 rounded px-1.5 py-1 text-[9.5px] text-[#6E6E6E]"
                    >
                      <span className="h-1.5 w-1.5 rounded-[2px]" style={{ background: color }} />
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 sm:p-3.5">
                <div className="flex items-center gap-1.5 text-[9px] text-[#5C5C5C]">
                  <span className="rounded border border-line px-1 py-0.5">Workspace</span>
                  <span className="text-[#3A3A3A]">/</span>
                  <span className="text-[#9C9C9C]">Overview</span>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-line bg-[#0D0D0D] px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-[#171717] text-[10px]">
                      H
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-foreground">Halcyon Labs</p>
                      <p className="text-[8.5px] text-[#5C5C5C]">
                        Starter plan · last activity 2m ago
                      </p>
                    </div>
                  </div>
                  <span className="rounded border border-line px-1.5 py-0.5 text-[8.5px] text-[#9C9C9C]">
                    View billing
                  </span>
                </div>

                <div className="mt-2 rounded-lg border border-line bg-[#0D0D0D] p-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[9.5px] font-medium text-foreground">Activity Log</p>
                    <p className="text-[8px] text-[#5C5C5C]">1 Sep – 7 Sep</p>
                  </div>
                  <div className="mt-2 grid grid-cols-7 gap-1">
                    {PREVIEW_DAYS.map((day) => (
                      <div key={day.id} className="space-y-1">
                        <p className="text-[7.5px] text-[#5C5C5C]">{day.label}</p>
                        <div className="flex flex-wrap gap-[2px]">
                          {Array.from({ length: day.runs }, (_, dot) => `${day.id}-run-${dot}`).map(
                            (id) => (
                              <span
                                key={id}
                                className="h-[3px] w-[3px] rounded-full bg-[#A78BFA]"
                              />
                            ),
                          )}
                        </div>
                        <div className="flex flex-wrap gap-[2px]">
                          {Array.from(
                            { length: day.spend },
                            (_, dot) => `${day.id}-spend-${dot}`,
                          ).map((id) => (
                            <span key={id} className="h-[3px] w-[3px] rounded-full bg-[#F59E0B]" />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-line bg-[#0D0D0D] p-2.5">
                    <p className="text-[9px] text-[#9C9C9C]">Workload balance</p>
                    <div className="mt-2 flex h-[58px] items-end gap-1.5">
                      {PREVIEW_BARS.map((bar) => (
                        <span
                          key={bar.id}
                          className="flex-1 rounded-t-[2px] bg-[#7CD44D]"
                          style={{ height: `${bar.height}%`, opacity: bar.height < 15 ? 0.5 : 1 }}
                        />
                      ))}
                    </div>
                    <p className="mt-1.5 flex items-center gap-1 text-[7.5px] text-[#5C5C5C]">
                      <span className="h-1 w-1 rounded-full bg-[#7CD44D]" /> No. of runs
                    </p>
                  </div>
                  <div className="rounded-lg border border-line bg-[#0D0D0D] p-2.5">
                    <p className="text-[9px] text-[#9C9C9C]">Outcome breakdown</p>
                    <div className="mt-2 flex h-[58px] items-end gap-1.5">
                      {STACKS.map((stack) => (
                        <div
                          key={stack.id}
                          className="flex flex-1 flex-col overflow-hidden rounded-t-[2px]"
                          style={{ height: `${stack.values.reduce((a, b) => a + b, 0)}%` }}
                        >
                          {["#7CD44D", "#F59E0B", "#3B82F6", "#EF5350"].map((color, slice) => (
                            <span
                              key={color}
                              style={{
                                background: color,
                                height: `${((stack.values[slice] ?? 0) / stack.values.reduce((a, b) => a + b, 0)) * 100}%`,
                              }}
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                    <p className="mt-1.5 flex flex-wrap gap-1.5 text-[7.5px] text-[#5C5C5C]">
                      <span className="flex items-center gap-1">
                        <span className="h-1 w-1 rounded-full bg-[#7CD44D]" /> OK
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="h-1 w-1 rounded-full bg-[#F59E0B]" /> Input
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="h-1 w-1 rounded-full bg-[#3B82F6]" /> Output
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="h-1 w-1 rounded-full bg-[#EF5350]" /> Fail
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Definition strip */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-6 rounded-xl border border-line bg-[#0D0D0D] p-6 sm:grid-cols-[1.15fr_1fr] sm:p-7">
          <div>
            <p className="section-label">The metric that matters</p>
            <h2 className="mt-2.5 text-[1.7rem] font-medium leading-tight tracking-[-0.03em] text-foreground">
              Cost per successful task
            </h2>
            <p className="mt-2.5 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
              Cheap failures are the most expensive thing an agent can produce. CPST divides total
              spend by tasks that actually succeeded, so a cheaper model that fails more often never
              looks like a win.
            </p>
            <Link
              href="/docs/detectors"
              className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Read the methodology <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="flex flex-col justify-center gap-2">
            <div className="rounded-lg border border-line bg-[#111111] p-3.5">
              <div className="flex items-center justify-between text-[11px] text-subtle">
                <span>Total inference spend</span>
                <span className="font-mono text-foreground">$2,481.20</span>
              </div>
              <div className="mt-2 h-px bg-line" />
              <div className="mt-2 flex items-center justify-between text-[11px] text-subtle">
                <span>Successful tasks</span>
                <span className="font-mono text-foreground">64,207</span>
              </div>
              <div className="mt-3 flex items-center justify-between rounded-md bg-[#171717] px-3 py-2">
                <p className="text-[9.5px] uppercase tracking-[0.1em] text-subtle">CPST</p>
                <p className="text-[18px] font-medium tabular-nums text-foreground">$0.0386</p>
              </div>
            </div>
            <p className="px-1 text-[10px] text-[#5C5C5C]">
              Example calculation · your dashboard uses provider-reported usage.
            </p>
          </div>
        </div>
      </section>

      {/* Detectors */}
      <section id="detectors" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="section-label">Detection</p>
            <h2 className="mt-2 text-[1.7rem] font-medium leading-tight tracking-[-0.03em] text-foreground">
              Eight ways agents waste money.
            </h2>
            <p className="mt-2 max-w-lg text-[12.5px] leading-relaxed text-muted-foreground">
              Every detector runs on assembled traces, attaches span-level evidence and estimates
              savings from your actual provider rates.
            </p>
          </div>
          <Badge tone="emerald">
            <ShieldCheck className="h-3 w-3" /> Evidence in every finding
          </Badge>
        </div>

        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {DETECTORS.map((detector) => (
            <div
              key={detector.id}
              className="group rounded-lg border border-line bg-[#0D0D0D] p-3.5 transition-colors hover:border-[#2E2E2E] hover:bg-[#111111]"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono text-[9.5px] text-[#6E6E6E]">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: detector.color }}
                  />
                  {detector.id}
                </span>
                <ArrowUpRight className="h-2.5 w-2.5 text-subtle opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
              <p className="mt-2 text-[12px] font-medium text-foreground">{detector.name}</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-[#6E6E6E]">{detector.copy}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-line bg-[#0D0D0D] p-6 sm:p-7">
          <p className="section-label">How it works</p>
          <h2 className="mt-2 text-[1.7rem] font-medium leading-tight tracking-[-0.03em] text-foreground">
            From raw spans to a verified fix.
          </h2>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              {STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="flex gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-[#151515] text-[#A78BFA]">
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                    </span>
                    <div>
                      <p className="text-[12px] font-medium text-foreground">
                        <span className="mr-2 font-mono text-[9.5px] text-[#5C5C5C]">
                          0{index + 1}
                        </span>
                        {step.title}
                      </p>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                        {step.copy}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="overflow-hidden rounded-lg border border-line bg-[#080808]">
              <div className="flex items-center gap-2 border-b border-line px-3 py-2">
                <Terminal className="h-3 w-3 text-[#5C5C5C]" />
                <span className="font-mono text-[9.5px] text-[#5C5C5C]">terminal</span>
                <span className="ml-auto rounded border border-emerald/25 bg-emerald-soft px-1.5 py-0.5 text-[8px] text-emerald">
                  exit 0
                </span>
              </div>
              <pre className="overflow-x-auto p-3.5 font-mono text-[10px] leading-[1.85] text-[#9C9C9C]">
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
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-2 lg:grid-cols-3">
          <div className="rounded-xl border border-line bg-[#0D0D0D] p-5 lg:col-span-2">
            <div className="flex items-center gap-2 text-[#A78BFA]">
              <GitCompare className="h-3.5 w-3.5" strokeWidth={1.8} />
              <p className="text-[9.5px] uppercase tracking-[0.12em]">Private Replay preview</p>
            </div>
            <h3 className="mt-2.5 text-[1.45rem] font-medium leading-tight tracking-[-0.03em] text-foreground">
              Compare a candidate change.
            </h3>
            <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-muted-foreground">
              In the private preview, compare the token cost and latency of two model responses
              using exact text or JSON equivalence.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { label: "Original", value: "$2.45", tone: "text-foreground" },
                { label: "Candidate", value: "$0.89", tone: "text-foreground" },
                { label: "Delta", value: "−63.7%", tone: "text-emerald" },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-line bg-[#111111] p-2.5">
                  <p className="text-[9px] uppercase tracking-[0.1em] text-[#5C5C5C]">
                    {item.label}
                  </p>
                  <p className={`mt-1 text-[16px] font-medium tabular-nums ${item.tone}`}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-line bg-[#0D0D0D] p-5">
            <div>
              <div className="flex items-center gap-2 text-emerald">
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
                <p className="text-[9.5px] uppercase tracking-[0.12em]">Private by default</p>
              </div>
              <h3 className="mt-2.5 text-[1.3rem] font-medium leading-tight tracking-[-0.03em] text-foreground">
                Hashes, not prompt bodies.
              </h3>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">
                Payload modes let you store only hashes, truncated previews or full bodies per
                project. Redaction and retention are enforced at ingest.
              </p>
            </div>
            <div className="space-y-1.5">
              {["Hash-only payloads", "Per-project retention", "SSRF-guarded imports"].map(
                (item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2 text-[10.5px] text-muted-foreground"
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
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="text-center">
          <p className="section-label">Pricing</p>
          <h2 className="mt-2 text-[1.7rem] font-medium tracking-[-0.03em] text-foreground">
            Start on the free tier.
          </h2>
          <p className="mt-2 text-[12px] text-muted-foreground">
            Upgrade for higher span limits, more detectors, and longer retention. The first 30
            customers keep $15 for as long as they stay.
          </p>
        </div>

        <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`relative flex flex-col rounded-xl border p-4 ${
                plan.highlighted ? "border-[#3A3A3A] bg-[#131313]" : "border-line bg-[#0D0D0D]"
              }`}
            >
              {plan.badge && (
                <span className="absolute right-3 top-3 rounded-full border border-brand/30 bg-brand/12 px-2 py-0.5 text-[9px] font-medium text-brand-200">
                  {plan.badge}
                </span>
              )}
              {plan.highlighted && !plan.badge && (
                <span className="absolute right-3 top-3 rounded-full border border-line bg-[#1E1E1E] px-2 py-0.5 text-[9px] font-medium text-muted-foreground">
                  Popular
                </span>
              )}
              <p className="text-[12px] font-medium text-foreground">{plan.name}</p>
              <p className="mt-2 text-[26px] font-medium tracking-[-0.03em] text-foreground">
                {plan.price}
                <span className="text-[10.5px] font-normal text-[#5C5C5C]">{plan.cadence}</span>
              </p>
              <p className="mt-1 text-[10.5px] text-muted-foreground">{plan.spans}</p>
              <ul className="mt-4 flex-1 space-y-1.5">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-1.5 text-[10.5px] text-muted-foreground"
                  >
                    <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald" />
                    {feature}
                  </li>
                ))}
              </ul>
              <Link
                href="/dashboard"
                className={`mt-4 flex h-8 w-full items-center justify-center gap-1.5 rounded-lg text-[11.5px] font-medium ${
                  plan.highlighted
                    ? "border border-[#E8E8E8] bg-[#F5F5F5] text-[#0A0A0A] hover:bg-white"
                    : "border border-line bg-[#151515] text-foreground hover:bg-[#1C1C1C]"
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
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
        <div className="relative overflow-hidden rounded-xl border border-line bg-[#0D0D0D] px-6 py-12 text-center">
          <div className="pointer-events-none absolute inset-0 bg-hero-glow" />
          <div className="relative">
            <Activity className="mx-auto h-5 w-5 text-[#A78BFA]" />
            <h2 className="mt-3 text-[1.9rem] font-medium leading-tight tracking-[-0.03em] text-foreground">
              Your agents are telling you where the money goes.
            </h2>
            <p className="mx-auto mt-2 max-w-md text-[12px] text-muted-foreground">
              Start with the demo workspace, then point the SDK at your own. The first finding
              usually lands within one run.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link href="/dashboard" className="btn-primary h-9 px-3.5">
                <Gauge className="h-3.5 w-3.5" />
                Open dashboard
              </Link>
              <Link href="/docs/quickstart" className="btn h-9 px-3.5">
                <Database className="h-3.5 w-3.5" />
                Integration guide
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-[10.5px] text-[#5C5C5C] sm:flex-row sm:px-6">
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
