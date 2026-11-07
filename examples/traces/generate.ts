import { createWriteStream } from "fs";
import { Readable } from "stream";

export interface TraceGeneratorConfig {
  traceCount: number;
  spansPerTrace: number;
  loopRate: number; // 0-1: probability of repeating LLM sequence
  uncachedPrefixRate: number; // 0-1: probability of repeated prefix without cache
  unusedToolsRate: number; // 0-1: probability of unused tool definitions
  retryStormRate: number; // 0-1: probability of error retry patterns
  seed: number;
}

const DEFAULT_CONFIG: TraceGeneratorConfig = {
  traceCount: 100,
  spansPerTrace: 50,
  loopRate: 0.3,
  uncachedPrefixRate: 0.2,
  unusedToolsRate: 0.15,
  retryStormRate: 0.1,
  seed: 42,
};

// Simple seeded random for reproducibility
class SeededRandom {
  constructor(private seed: number) {}

  next(): number {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  choice<T>(arr: T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }

  range(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min));
  }
}

interface Span {
  spanId: string;
  parentSpanId: string | null;
  kind: string;
  name: string;
  startTime: number;
  endTime: number;
  status: "ok" | "error";
  model?: string;
  provider?: string;
  inputTokens?: number;
  outputTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  costUsd: number;
  inputHash?: string;
  outputHash?: string;
  messageHashes?: string[];
  toolCallsRequested?: Array<{ name: string; argsHash: string }>;
  toolDefs?: Array<{ name: string; tokens: number }>;
  resultTokens?: number;
  attributes: Record<string, unknown>;
}

interface Trace {
  traceId: string;
  projectId: string;
  spans: Span[];
  taskType: string | null;
  outcome: "success" | "failure" | "unknown";
  outcomeSource: "sdk" | null;
}

function generateHash(input: string, seed: number): string {
  let hash = seed;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) - hash) + input.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).substring(0, 8);
}

function generateTrace(
  traceId: string,
  config: TraceGeneratorConfig,
  rng: SeededRandom,
): Trace {
  const spans: Span[] = [];
  const startTime = Date.now();
  let currentTime = startTime;
  const rootSpanId = `sp_${traceId}_root`;

  // Create root agent span
  const rootSpan: Span = {
    spanId: rootSpanId,
    parentSpanId: null,
    kind: "agent",
    name: "research-agent",
    startTime: currentTime,
    endTime: currentTime + 10000,
    status: "ok",
    costUsd: 0,
    attributes: { taskType: "research" },
  };
  spans.push(rootSpan);

  // Generate LLM and tool spans
  let llmSequence = 0;
  let lastInputHash = "";
  let hasLoop = rng.next() < config.loopRate;
  let loopCount = 0;

  for (let i = 0; i < config.spansPerTrace; i++) {
    currentTime += rng.range(100, 500);

    // Create LLM span
    const inputHash = hasLoop && loopCount < 3 ? lastInputHash : generateHash(`input_${i}`, i);
    lastInputHash = inputHash;

    const llmSpan: Span = {
      spanId: `sp_${traceId}_llm_${i}`,
      parentSpanId: rootSpanId,
      kind: "llm",
      name: "step",
      startTime: currentTime,
      endTime: currentTime + 500,
      status: rng.next() < 0.05 ? "error" : "ok",
      model: rng.choice(["claude-3-opus", "gpt-4", "claude-3-sonnet"]),
      provider: rng.choice(["anthropic", "openai"]),
      inputTokens: rng.range(500, 3000),
      outputTokens: rng.range(100, 500),
      costUsd: rng.next() * 0.5,
      inputHash,
      outputHash: generateHash(`output_${i}`, i),
      messageHashes: Array.from(
        { length: rng.range(2, 5) },
        (_, j) => `msg_${i}_${j}_${generateHash(`msg_${i}_${j}`, i)}`,
      ),
      cacheReadTokens: rng.next() < config.uncachedPrefixRate ? 0 : rng.range(500, 2000),
      toolCallsRequested: [{ name: rng.choice(["search", "analyze", "summarize"]), argsHash: generateHash(`args_${i}`, i) }],
      toolDefs:
        rng.next() < config.unusedToolsRate
          ? [
              { name: "search", tokens: 150 },
              { name: "unused_tool", tokens: 200 },
            ]
          : [{ name: "search", tokens: 150 }],
      attributes: {},
    };
    spans.push(llmSpan);

    // Create tool span
    currentTime += 200;
    const toolSpan: Span = {
      spanId: `sp_${traceId}_tool_${i}`,
      parentSpanId: rootSpanId,
      kind: "tool",
      name: rng.choice(["search", "analyze", "summarize"]),
      startTime: currentTime,
      endTime: currentTime + 300,
      status: rng.next() < config.retryStormRate ? "error" : "ok",
      costUsd: rng.next() * 0.1,
      resultTokens: rng.range(100, 2000),
      outputHash: generateHash(`tool_output_${i}`, i),
      attributes: {},
    };
    spans.push(toolSpan);

    if (hasLoop && loopCount < 3) {
      loopCount++;
    } else if (loopCount > 0) {
      hasLoop = false;
      loopCount = 0;
    }
  }

  // Update root span end time
  rootSpan.endTime = currentTime + 1000;

  return {
    traceId,
    projectId: "proj_wasteful",
    spans,
    taskType: "research",
    outcome: rng.next() < 0.9 ? "success" : "failure",
    outcomeSource: "sdk",
  };
}

async function generateTraces(
  outputPath: string,
  config: Partial<TraceGeneratorConfig> = {},
): Promise<void> {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  const rng = new SeededRandom(finalConfig.seed);

  const writeStream = createWriteStream(outputPath);
  let tracesGenerated = 0;

  return new Promise((resolve, reject) => {
    writeStream.on("error", reject);

    const generateBatch = async (): Promise<void> => {
      while (tracesGenerated < finalConfig.traceCount) {
        const traceId = `tr_${tracesGenerated.toString().padStart(6, "0")}`;
        const trace = generateTrace(traceId, finalConfig, rng);

        const jsonLine = JSON.stringify(trace);
        if (!writeStream.write(`${jsonLine}\n`)) {
          // Buffer is full, wait for drain
          await new Promise((resolveWrite) => writeStream.once("drain", resolveWrite));
        }

        tracesGenerated++;

        if (tracesGenerated % 10 === 0) {
          console.log(`Generated ${tracesGenerated}/${finalConfig.traceCount} traces`);
        }
      }

      writeStream.end();
      writeStream.on("finish", resolve);
    };

    generateBatch().catch(reject);
  });
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const output = args[0] || "wasteful-agent.jsonl";

  const isWasteful = output.includes("wasteful");

  console.log(`Generating ${isWasteful ? "wasteful" : "clean"} traces...`);

  await generateTraces(output, {
    traceCount: 100,
    spansPerTrace: 50,
    ...(isWasteful && {
      loopRate: 0.3,
      uncachedPrefixRate: 0.25,
      unusedToolsRate: 0.2,
      retryStormRate: 0.15,
    }),
    ...(!isWasteful && {
      loopRate: 0,
      uncachedPrefixRate: 0,
      unusedToolsRate: 0,
      retryStormRate: 0,
    }),
  });

  console.log(`Generated traces written to ${output}`);
}

main().catch(console.error);
