"use client";

import { useState } from "react";
import { ArrowRight, Code, FileUp, Send, Check } from "lucide-react";

type Step = "method" | "instructions" | "verify" | "complete";

interface IngestMethod {
  id: "sdk" | "otlp" | "upload";
  name: string;
  description: string;
  icon: React.ReactNode;
  complexity: "Easy" | "Medium" | "Hard";
}

const ingestMethods: IngestMethod[] = [
  {
    id: "sdk",
    name: "TypeScript SDK",
    description: "Native SDK with automatic span tracking and OpenAI integration",
    icon: <Code size={32} />,
    complexity: "Easy",
  },
  {
    id: "otlp",
    name: "OpenTelemetry (OTLP)",
    description: "Standard OpenTelemetry format for vendor-agnostic tracing",
    icon: <Send size={32} />,
    complexity: "Medium",
  },
  {
    id: "upload",
    name: "File Upload",
    description: "Import pre-recorded traces as JSONL files",
    icon: <FileUp size={32} />,
    complexity: "Easy",
  },
];

const codeExamples = {
  sdk: `import { LeanLoopClient } from "@leanloop/sdk";
import { wrapOpenAI } from "@leanloop/sdk/wrappers/openai";

// Initialize client
const client = new LeanLoopClient({
  apiKey: "your-api-key",
  projectId: "proj-123",
});

// Wrap OpenAI client
const openai = wrapOpenAI(new OpenAI());

// Use normally - traces auto-recorded
const result = await openai.chat.completions.create({
  model: "gpt-4",
  messages: [{ role: "user", content: "Hello" }],
});`,
  otlp: `curl -X POST http://api.leanloop.local/v1/otlp/v1/traces \\
  -H "Authorization: Bearer your-api-key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "resourceSpans": [{
      "resource": { "attributes": [] },
      "scopeSpans": [{
        "spans": [{
          "traceId": "abc123",
          "spanId": "def456",
          "name": "chat.completions.create",
          "attributes": [
            { "key": "model", "value": { "stringValue": "gpt-4" } }
          ]
        }]
      }]
    }]
  }'`,
  upload: `# Create traces.jsonl with one span per line:
{"traceId":"t1","spanId":"s1","kind":"llm","name":"chat","model":"gpt-4","status":"ok","inputTokens":42,"outputTokens":15}
{"traceId":"t2","spanId":"s2","kind":"llm","name":"chat","model":"gpt-3.5","status":"ok","inputTokens":38,"outputTokens":12}

# Upload via dashboard or CLI:
leanloop upload --project proj-123 traces.jsonl`,
};

export default function OnboardingPage() {
  const [step, setStep] = useState<Step>("method");
  const [selectedMethod, setSelectedMethod] = useState<
    "sdk" | "otlp" | "upload" | null
  >(null);
  const [copied, setCopied] = useState(false);

  const copyCode = () => {
    if (!selectedMethod) return;
    navigator.clipboard.writeText(codeExamples[selectedMethod]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30">
      <div className="mx-auto max-w-4xl px-4 py-12">
        {/* Header */}
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-bold text-foreground">Get Started with LeanLoop</h1>
          <p className="mt-2 text-muted-foreground">
            Choose how you want to integrate trace collection
          </p>
        </div>

        {/* Progress Steps */}
        <div className="mb-12 flex justify-center gap-2">
          {(["method", "instructions", "verify", "complete"] as Step[]).map(
            (s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div
                  className={`h-10 w-10 rounded-full flex items-center justify-center font-medium transition-all ${
                    step === s
                      ? "bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2"
                      : (["method", "instructions", "verify", "complete"].indexOf(step) > i
                          ? "bg-green-600 text-white"
                          : "bg-muted text-muted-foreground")
                  }`}
                >
                  {["method", "instructions", "verify", "complete"].indexOf(step) > i ? (
                    <Check size={20} />
                  ) : (
                    i + 1
                  )}
                </div>
                {i < 3 && <div className="h-1 w-8 bg-muted" />}
              </div>
            ),
          )}
        </div>

        {/* Step 1: Choose Method */}
        {step === "method" && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-foreground">
              Choose your integration method
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {ingestMethods.map((method) => (
                <button
                  key={method.id}
                  onClick={() => {
                    setSelectedMethod(method.id);
                    setStep("instructions");
                  }}
                  className={`rounded-lg border-2 p-6 text-left transition-all ${
                    selectedMethod === method.id
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <div className="mb-3 flex justify-between items-start">
                    <div className="text-primary">{method.icon}</div>
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-primary/20 text-primary">
                      {method.complexity}
                    </span>
                  </div>
                  <h3 className="font-semibold text-foreground">{method.name}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {method.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Instructions */}
        {step === "instructions" && selectedMethod && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold text-foreground">
                {ingestMethods.find((m) => m.id === selectedMethod)?.name}
              </h2>
              <button
                onClick={() => setStep("method")}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Change method
              </button>
            </div>

            <div className="rounded-lg border border-border bg-card p-6">
              <p className="mb-4 text-sm text-muted-foreground">
                Copy the code below and integrate it into your application:
              </p>
              <div className="relative rounded-lg bg-muted p-4 font-mono text-sm">
                <pre className="overflow-x-auto text-foreground/80">
                  <code>{codeExamples[selectedMethod]}</code>
                </pre>
                <button
                  onClick={copyCode}
                  className="absolute right-4 top-4 rounded-lg bg-primary px-3 py-1 text-sm text-primary-foreground hover:bg-primary/90"
                >
                  {copied ? "✓ Copied" : "Copy"}
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-blue-50 dark:bg-blue-950 p-4">
              <p className="text-sm text-blue-900 dark:text-blue-100">
                <strong>Tip:</strong> Make sure your API key is included in the
                Authorization header. You can find it in{" "}
                <a href="/dashboard/settings" className="underline hover:opacity-80">
                  Settings
                </a>
                .
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setStep("method")}
                className="flex-1 rounded-lg border border-border bg-background px-4 py-2 font-medium text-foreground hover:bg-muted"
              >
                ← Back
              </button>
              <button
                onClick={() => setStep("verify")}
                className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground hover:bg-primary/90"
              >
                Next <ArrowRight size={18} />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Verify */}
        {step === "verify" && selectedMethod && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-foreground">
              Verify your integration
            </h2>

            <div className="space-y-4 rounded-lg border border-border bg-card p-6">
              <div className="flex items-start gap-3">
                <div className="mt-1 h-6 w-6 rounded-full bg-green-600 flex items-center justify-center text-white flex-shrink-0">
                  <Check size={16} />
                </div>
                <div>
                  <p className="font-medium text-foreground">Integration Complete</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Your code is now sending traces to LeanLoop
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-1 h-6 w-6 rounded-full bg-yellow-600 flex items-center justify-center text-white flex-shrink-0">
                  <span className="text-xs font-bold">!</span>
                </div>
                <div>
                  <p className="font-medium text-foreground">Waiting for traces...</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Run your agent and make some API calls to generate traces
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <p className="text-sm text-muted-foreground">
                <strong>First trace expected in:</strong> 5-30 seconds
              </p>
              <div className="mt-3 h-2 w-full rounded-full bg-muted overflow-hidden">
                <div className="h-full w-1/3 bg-primary animate-pulse" />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setStep("instructions")}
                className="flex-1 rounded-lg border border-border bg-background px-4 py-2 font-medium text-foreground hover:bg-muted"
              >
                ← Back
              </button>
              <button
                onClick={() => setStep("complete")}
                className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground hover:bg-primary/90"
              >
                Continue <ArrowRight size={18} />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Complete */}
        {step === "complete" && (
          <div className="space-y-6 text-center">
            <div className="mx-auto h-16 w-16 rounded-full bg-green-100 dark:bg-green-950 flex items-center justify-center">
              <Check size={32} className="text-green-600 dark:text-green-400" />
            </div>

            <div>
              <h2 className="text-3xl font-bold text-foreground">All set!</h2>
              <p className="mt-2 text-muted-foreground">
                Your traces are now being collected and analyzed by LeanLoop
              </p>
            </div>

            <div className="rounded-lg border border-border bg-card p-6 text-left space-y-3">
              <h3 className="font-semibold text-foreground">What's next?</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex gap-2">
                  <span className="text-primary">✓</span>
                  <span>Check your <a href="/dashboard" className="text-primary hover:underline">dashboard</a> for incoming traces</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-primary">✓</span>
                  <span>Review findings and waste detection results</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-primary">✓</span>
                  <span>Implement fixes from the recommendations</span>
                </li>
              </ul>
            </div>

            <div className="flex gap-3">
              <a
                href="/dashboard"
                className="flex-1 rounded-lg border border-border bg-background px-4 py-2 font-medium text-foreground hover:bg-muted text-center"
              >
                View Dashboard
              </a>
              <a
                href="/dashboard/settings"
                className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground hover:bg-primary/90"
              >
                Go to Settings <ArrowRight size={18} />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
