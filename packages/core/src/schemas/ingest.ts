import { z } from "zod";

const isoDateString = z.string().datetime();

const usageSchema = z.object({
  inputTokens: z.number().nonnegative(),
  outputTokens: z.number().nonnegative(),
  cacheReadTokens: z.number().nonnegative().optional().default(0),
  cacheWriteTokens: z.number().nonnegative().optional().default(0),
  reasoningTokens: z.number().nonnegative().optional().default(0),
});

export type Usage = z.infer<typeof usageSchema>;

const toolCallSchema = z.object({
  name: z.string().min(1),
  arguments: z.record(z.string(), z.unknown()).optional(),
});

const messageSchema = z.object({
  role: z.string().min(1),
  content: z.string(),
});

const requestSchema = z.object({
  messages: z.array(messageSchema).optional(),
  messageHashes: z.array(z.string()).optional(),
  tools: z.array(z.unknown()).optional(),
  params: z.record(z.string(), z.unknown()).optional(),
});

export type Request = z.infer<typeof requestSchema>;

const responseSchema = z.object({
  content: z.string().optional(),
  outputHash: z.string().optional(),
  toolCalls: z.array(toolCallSchema).optional(),
});

export type Response = z.infer<typeof responseSchema>;

const spanStatusSchema = z.enum(["ok", "error"]);

const spanKindSchema = z.enum([
  "llm",
  "tool",
  "retrieval",
  "agent",
  "chain",
  "embedding",
  "custom",
]);

const toolDefSchema = z.object({
  name: z.string().min(1),
  tokens: z.number().nonnegative().optional(),
});

const baseLlmSpanSchema = z.object({
  traceId: z.string().min(1),
  spanId: z.string().min(1),
  parentSpanId: z.string().nullable().optional(),
  kind: z.literal("llm"),
  name: z.string().min(1),
  startTime: isoDateString,
  endTime: isoDateString,
  status: spanStatusSchema,
  provider: z.string().optional(),
  model: z.string().optional(),
  usage: usageSchema.optional(),
  costUsd: z.number().nonnegative().nullable().optional(),
  inputHash: z.string().optional(),
  outputHash: z.string().optional(),
  request: requestSchema.optional(),
  response: responseSchema.optional(),
  toolDefsHash: z.string().optional(),
  toolDefs: z.array(toolDefSchema).optional(),
  messageHashes: z.array(z.string()).optional(),
  attributes: z.record(z.string(), z.unknown()).optional().default({}),
});

const baseToolSpanSchema = z.object({
  traceId: z.string().min(1),
  spanId: z.string().min(1),
  parentSpanId: z.string().nullable().optional(),
  kind: z.literal("tool"),
  name: z.string().min(1),
  startTime: isoDateString,
  endTime: isoDateString,
  status: spanStatusSchema,
  costUsd: z.number().nonnegative().nullable().optional(),
  toolArgsHash: z.string().optional(),
  outputHash: z.string().optional(),
  resultTokens: z.number().nonnegative().optional(),
  attributes: z.record(z.string(), z.unknown()).optional().default({}),
});

const baseOtherSpanSchema = z.object({
  traceId: z.string().min(1),
  spanId: z.string().min(1),
  parentSpanId: z.string().nullable().optional(),
  kind: spanKindSchema.exclude(["llm", "tool"]),
  name: z.string().min(1),
  startTime: isoDateString,
  endTime: isoDateString,
  status: spanStatusSchema,
  costUsd: z.number().nonnegative().nullable().optional(),
  resultTokens: z.number().nonnegative().optional(),
  outputHash: z.string().optional(),
  attributes: z.record(z.string(), z.unknown()).optional().default({}),
});

const spanSchema = z.discriminatedUnion("kind", [
  baseLlmSpanSchema,
  baseToolSpanSchema,
  baseOtherSpanSchema,
]);

export type Span = z.infer<typeof spanSchema>;

const sdkInfoSchema = z.object({
  name: z.string().min(1),
  version: z.string().min(1),
});

export type SdkInfo = z.infer<typeof sdkInfoSchema>;

export const ingestBatchSchema = z.object({
  sdk: sdkInfoSchema,
  environment: z.string().default("unknown"),
  release: z.string().optional(),
  spans: z.array(spanSchema).min(1).max(5000),
});

export type IngestBatch = z.infer<typeof ingestBatchSchema>;

export function validateIngestBatch(data: unknown): {
  batch: IngestBatch | null;
  errors: string[];
} {
  const result = ingestBatchSchema.safeParse(data);

  if (result.success) {
    return { batch: result.data, errors: [] };
  }

  const errors = result.error.issues.map((issue) => {
    const path = issue.path.join(".");
    return `${path || "root"}: ${issue.message}`;
  });

  return { batch: null, errors };
}
