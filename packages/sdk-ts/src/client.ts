import { AsyncLocalStorage } from "node:async_hooks";

import { type RedactionRule, getDefaultRedactionRules, redactObject } from "@leanloop/core";

export interface LeanLoopClientConfig {
  apiKey: string;
  projectId: string;
  baseUrl?: string;
  batchSize?: number;
  batchIntervalMs?: number;
  redactionRules?: RedactionRule[];
  enabled?: boolean;
}

export interface SpanData {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  kind: string;
  name: string;
  startTime: Date;
  endTime?: Date;
  status: "ok" | "error";
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  input?: unknown;
  output?: unknown;
  error?: {
    message: string;
    stack?: string;
  };
}

export class LeanLoopClient {
  private config: Required<LeanLoopClientConfig>;
  private spans: SpanData[] = [];
  private batchTimer: NodeJS.Timeout | null = null;
  private contextStorage = new AsyncLocalStorage<string>();

  constructor(config: LeanLoopClientConfig) {
    this.config = {
      apiKey: config.apiKey,
      projectId: config.projectId,
      baseUrl: config.baseUrl || "http://localhost:3001",
      batchSize: config.batchSize || 100,
      batchIntervalMs: config.batchIntervalMs || 5000,
      redactionRules: config.redactionRules || getDefaultRedactionRules(),
      enabled: config.enabled !== false,
    };

    if (this.config.enabled) {
      this.startBatchTimer();
    }
  }

  private startBatchTimer() {
    this.batchTimer = setInterval(() => {
      this.flush().catch((err) => console.error("[LeanLoop] Flush failed:", err));
    }, this.config.batchIntervalMs);

    if (this.batchTimer.unref) {
      this.batchTimer.unref(); // Don't keep process alive
    }
  }

  recordSpan(span: SpanData) {
    if (!this.config.enabled) return;

    // Redact sensitive data
    const redacted = {
      ...span,
      input: redactObject(span.input, this.config.redactionRules),
      output: redactObject(span.output, this.config.redactionRules),
    };

    this.spans.push(redacted);

    if (this.spans.length >= this.config.batchSize) {
      this.flush().catch((err) => console.error("[LeanLoop] Flush failed:", err));
    }
  }

  async flush() {
    if (!this.config.enabled || this.spans.length === 0) return;

    const spansToSend = this.spans.splice(0, this.config.batchSize);
    const traceId = spansToSend[0]?.traceId || "unknown";

    try {
      const response = await fetch(`${this.config.baseUrl}/v1/ingest/spans`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sdk: { name: "leanloop-sdk-ts", version: "0.1.0" },
          projectId: this.config.projectId,
          traceId,
          spans: spansToSend.map((span) => ({
            ...span,
            endTime: span.endTime ?? new Date(),
            ...(span.kind === "llm" &&
              (span.inputTokens !== undefined || span.outputTokens !== undefined) && {
                usage: {
                  inputTokens: span.inputTokens ?? 0,
                  outputTokens: span.outputTokens ?? 0,
                  cacheReadTokens: span.cacheReadTokens ?? 0,
                  cacheWriteTokens: span.cacheWriteTokens ?? 0,
                },
              }),
          })),
        }),
      });

      if (!response.ok && response.status !== 202) {
        console.error(`[LeanLoop] Ingest failed: ${response.statusText}`);
      }
    } catch (error) {
      console.error("[LeanLoop] Network error:", error);
      // Don't throw - SDK should never block user code
    }
  }

  async shutdown() {
    if (this.batchTimer) {
      clearInterval(this.batchTimer);
      this.batchTimer = null;
    }
    await this.flush();
  }

  getTraceContext(): string {
    return this.contextStorage.getStore() || "";
  }

  setTraceContext(fn: (traceId: string) => Promise<void>, traceId: string) {
    return this.contextStorage.run(traceId, () => fn(traceId));
  }
}

let globalClient: LeanLoopClient | null = null;

export function initLeanLoop(config: LeanLoopClientConfig): LeanLoopClient {
  globalClient = new LeanLoopClient(config);
  return globalClient;
}

export function getLeanLoopClient(): LeanLoopClient | null {
  return globalClient;
}
