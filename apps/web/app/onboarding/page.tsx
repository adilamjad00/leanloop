"use client";

import { Brand } from "@/components/brand";
import { CopyButton } from "@/components/copy-button";
import { Badge, Card } from "@/components/ui";
import { cn } from "@/lib/cn";
import { ArrowLeft, ArrowRight, Check, Code2, FileUp, Send, Terminal } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

type Step = "method" | "instructions" | "done";
type MethodId = "sdk" | "otlp" | "upload";

type Method = {
  id: MethodId;
  name: string;
  description: string;
  icon: typeof Code2;
  effort: string;
};

const METHODS: [Method, Method, Method] = [
  {
    id: "sdk",
    name: "TypeScript SDK",
    description: "Wrap your agent once and get span-level traces automatically.",
    icon: Code2,
    effort: "5 minutes",
  },
  {
    id: "otlp",
    name: "OpenTelemetry",
    description: "Send OTLP/HTTP traces from any language or existing collector.",
    icon: Send,
    effort: "10 minutes",
  },
  {
    id: "upload",
    name: "File import",
    description: "Upload a JSONL export to audit historical runs before instrumenting.",
    icon: FileUp,
    effort: "2 minutes",
  },
];

const SNIPPETS: Record<MethodId, string> = {
  sdk: `import { LeanLoopClient } from "@leanloop/sdk";

const leanloop = new LeanLoopClient({
  apiKey: process.env.LEANLOOP_API_KEY!,
  projectId: process.env.LEANLOOP_PROJECT_ID!,
});

await leanloop.trace(
  { taskType: "refund_request", agent: "atlas" },
  async () => refundAgent.invoke(input),
);`,
  otlp: `curl -X POST http://localhost:3001/v1/ingest \\
  -H "Authorization: Bearer $LEANLOOP_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "traceId": "run_01",
    "taskType": "support_triage",
    "outcome": "success",
    "spans": [{
      "spanId": "s1",
      "name": "gpt-4o-mini completion",
      "kind": "llm",
      "model": "gpt-4o-mini",
      "inputTokens": 1840,
      "outputTokens": 220,
      "costUsd": 0.0041,
      "startTime": "2026-11-10T09:00:00Z",
      "endTime": "2026-11-10T09:00:02Z"
    }]
  }'`,
  upload: `# One JSON object per line
{"traceId":"t1","spanId":"s1","kind":"llm","name":"chat","model":"gpt-4o-mini","status":"ok","inputTokens":1840,"outputTokens":220,"costUsd":0.0041}

# Upload from the CLI
leanloop upload --project $LEANLOOP_PROJECT_ID runs.jsonl`,
};

const STEPS = ["Method", "Connect", "Verify"];

export default function OnboardingPage() {
  const [step, setStep] = useState<Step>("method");
  const [method, setMethod] = useState<MethodId>("sdk");

  const index = step === "method" ? 0 : step === "instructions" ? 1 : 2;
  const selected = METHODS.find((item) => item.id === method) ?? METHODS[0];

  return (
    <div className="min-h-screen bg-background">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-hero-glow" />
      <header className="relative z-10 mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
        <Brand href="/" />
        <Link href="/dashboard" className="text-[12px] text-muted-foreground hover:text-foreground">
          Skip to dashboard
        </Link>
      </header>

      <main className="relative z-10 mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6">
        <div className="text-center">
          <p className="section-label">Onboarding</p>
          <h1 className="mt-2 font-display text-[2.4rem] leading-tight text-foreground">
            Send your first trace.
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-[13px] leading-relaxed text-muted-foreground">
            Pick the integration that matches your stack. You will see the run, its spans and a CPST
            number before the end of this page.
          </p>
        </div>

        <div className="mx-auto mt-7 flex max-w-sm items-center justify-between">
          {STEPS.map((label, stepIndex) => (
            <div key={label} className="flex flex-1 items-center last:flex-none">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full border text-[10.5px] font-semibold",
                    stepIndex < index
                      ? "border-emerald/40 bg-emerald-soft text-emerald"
                      : stepIndex === index
                        ? "border-brand/50 bg-brand text-white"
                        : "border-line bg-elevated text-subtle",
                  )}
                >
                  {stepIndex < index ? <Check className="h-3 w-3" /> : stepIndex + 1}
                </span>
                <span
                  className={cn(
                    "text-[11px]",
                    stepIndex <= index ? "text-foreground" : "text-subtle",
                  )}
                >
                  {label}
                </span>
              </div>
              {stepIndex < STEPS.length - 1 && <span className="mx-3 h-px flex-1 bg-line" />}
            </div>
          ))}
        </div>

        {step === "method" && (
          <div className="mt-8">
            <div className="grid gap-2.5 sm:grid-cols-3">
              {METHODS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMethod(item.id);
                      setStep("instructions");
                    }}
                    className={cn(
                      "group rounded-xl border p-4 text-left transition-colors",
                      method === item.id
                        ? "border-brand/50 bg-brand/10"
                        : "border-line bg-panel hover:border-line hover:bg-elevated/50",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-brand-200">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-[10px] text-subtle">{item.effort}</span>
                    </div>
                    <p className="mt-3 text-[12.5px] font-medium text-foreground">{item.name}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-subtle">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-subtle">
              Already ingesting?
              <Link href="/dashboard" className="text-brand-200 hover:text-brand-100">
                Check your dashboard →
              </Link>
            </div>
          </div>
        )}

        {step === "instructions" && (
          <div className="mt-8 space-y-4">
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Terminal className="h-3.5 w-3.5 text-subtle" />
                  <span className="text-[12.5px] font-medium text-foreground">{selected.name}</span>
                  <Badge>{selected.effort}</Badge>
                </div>
                <CopyButton value={SNIPPETS[method]} label="Copy snippet" />
              </div>
              <pre className="overflow-x-auto bg-[#0C0C0E] p-4 text-[11.5px] leading-[1.8] text-[#B9B1E9]">
                <code>{SNIPPETS[method]}</code>
              </pre>
            </Card>

            <Card className="flex items-start gap-3 p-4">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-brand/40 bg-brand/15 text-brand-200">
                1
              </span>
              <div className="text-[12px] leading-relaxed text-muted-foreground">
                Generate a key in{" "}
                <Link href="/dashboard/settings" className="text-brand-200 hover:text-brand-100">
                  workspace settings
                </Link>{" "}
                and export it as <code className="rounded bg-elevated px-1">LEANLOOP_API_KEY</code>.
                The local API listens on{" "}
                <code className="rounded bg-elevated px-1">http://localhost:3001</code>.
              </div>
            </Card>

            <div className="flex gap-2">
              <button type="button" onClick={() => setStep("method")} className="btn flex-1 py-2.5">
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
              <button
                type="button"
                onClick={() => setStep("done")}
                className="btn-primary flex-1 py-2.5"
              >
                I sent a trace <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {step === "done" && (
          <div className="mt-8 space-y-4">
            <Card className="p-7 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald/30 bg-emerald-soft text-emerald">
                <Check className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-display text-[1.9rem] leading-tight text-foreground">
                You&apos;re connected.
              </h2>
              <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
                Traces appear on the overview within seconds. Detectors run after a trace is
                assembled, so the first findings usually land on the next refresh.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link href="/dashboard" className="btn-primary">
                  Open dashboard <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/dashboard/settings" className="btn">
                  API keys
                </Link>
              </div>
            </Card>

            <div className="grid gap-2.5 sm:grid-cols-3">
              {[
                "Watch CPST on the overview",
                "Review ranked findings",
                "Replay a fix before shipping",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2 rounded-lg border border-line/70 bg-panel p-3 text-[11.5px] text-muted-foreground"
                >
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
