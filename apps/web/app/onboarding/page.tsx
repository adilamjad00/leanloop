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
    description:
      "Import a JSONL file with one native span per line. Requires configured object storage.",
    icon: FileUp,
    effort: "5 minutes",
  },
];

const SNIPPETS: Record<MethodId, string> = {
  sdk: `import { LeanLoopClient } from "@leanloop/sdk";
import { randomUUID } from "node:crypto";

const client = new LeanLoopClient({
  apiKey: process.env.LEANLOOP_API_KEY!,
  projectId: process.env.LEANLOOP_PROJECT_ID!,
  baseUrl: process.env.LEANLOOP_API_URL!,
});

const traceId = randomUUID();
client.recordSpan({
  traceId,
  spanId: randomUUID(),
  name: "onboarding.sdk",
  kind: "agent",
  startTime: new Date(),
  endTime: new Date(),
  status: "ok",
});
await client.shutdown();
console.log(traceId);`,
  otlp: `import { randomBytes } from "node:crypto";

const traceId = randomBytes(16).toString("hex");
const end = BigInt(Date.now()) * 1_000_000n;
const response = await fetch(process.env.LEANLOOP_API_URL + "/v1/otlp/v1/traces", {
  method: "POST",
  headers: {
    Authorization: "Bearer " + process.env.LEANLOOP_API_KEY,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    resourceSpans: [{ scopeSpans: [{ spans: [{
      traceId,
      spanId: randomBytes(8).toString("hex"),
      name: "onboarding.otlp",
      startTimeUnixNano: String(end - 1_000_000n),
      endTimeUnixNano: String(end),
    }] }] }],
  }),
});
if (response.status !== 202) throw new Error(await response.text());
console.log(traceId);`,
  upload: `import { openAsBlob } from "node:fs";

const api = process.env.LEANLOOP_API_URL;
const headers = { Authorization: "Bearer " + process.env.LEANLOOP_API_KEY };
const file = await openAsBlob("runs.jsonl");

async function post(path, input) {
  const response = await fetch(api + path, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

const { uploadId, uploadUrl } = await post("/v1/files/upload/request", {
  projectId: process.env.LEANLOOP_PROJECT_ID,
});
const uploaded = await fetch(uploadUrl, { method: "PUT", body: file });
if (!uploaded.ok) throw new Error(await uploaded.text());
await post("/v1/files/upload/complete", { uploadId, fileSize: file.size });
for (;;) {
  const response = await fetch(api + "/v1/files/upload/" + uploadId + "/progress", { headers });
  if (!response.ok) throw new Error(await response.text());
  const progress = await response.json();
  console.log(progress);
  if (progress.status === "completed") break;
  if (progress.status === "failed") throw new Error("The import job failed");
  await new Promise((resolve) => setTimeout(resolve, 1000));
}`,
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
      <header className="relative z-10 mx-auto flex h-12 max-w-4xl items-center justify-between px-4 sm:px-6">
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
            Pick an integration and send a test span.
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
                For the SDK and file import, also set <code>LEANLOOP_PROJECT_ID</code> from project
                settings. Set <code>LEANLOOP_API_URL</code> to your API origin. The local API
                listens on <code className="rounded bg-elevated px-1">http://127.0.0.1:3001</code>.
                {method === "sdk"
                  ? " Run the example in your TypeScript project with @leanloop/sdk installed."
                  : " Save the sample as onboarding.mjs, then run node onboarding.mjs with Node.js 22."}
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
                Find your test trace.
              </h2>
              <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
                Open Traces and look for your test trace. If it is missing, check that the key
                belongs to the selected project and the worker is running.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link href="/dashboard/traces" className="btn-primary">
                  Open Traces <ArrowRight className="h-3.5 w-3.5" />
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
