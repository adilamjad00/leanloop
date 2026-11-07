const fs = require("fs");

class SeededRandom {
  constructor(seed) {
    this.seed = seed;
  }

  next() {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  choice(arr) {
    return arr[Math.floor(this.next() * arr.length)];
  }

  range(min, max) {
    return min + Math.floor(this.next() * (max - min));
  }
}

function generateHash(input, seed) {
  let hash = seed;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).substring(0, 8);
}

function generateTrace(traceId, config, rng) {
  const spans = [];
  const startTime = Date.now();
  let currentTime = startTime;
  const rootSpanId = `sp_${traceId}_root`;

  spans.push({
    spanId: rootSpanId,
    parentSpanId: null,
    kind: "agent",
    name: "research-agent",
    startTime: currentTime,
    endTime: currentTime + 10000,
    status: "ok",
    costUsd: 0,
    attributes: { taskType: "research" },
  });

  let lastInputHash = "";
  let hasLoop = rng.next() < config.loopRate;
  let loopCount = 0;

  for (let i = 0; i < config.spansPerTrace; i++) {
    currentTime += rng.range(100, 500);

    const inputHash = hasLoop && loopCount < 3 ? lastInputHash : generateHash(`input_${i}`, i);
    lastInputHash = inputHash;

    spans.push({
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
      toolCallsRequested: [
        {
          name: rng.choice(["search", "analyze", "summarize"]),
          argsHash: generateHash(`args_${i}`, i),
        },
      ],
      toolDefs:
        rng.next() < config.unusedToolsRate
          ? [
              { name: "search", tokens: 150 },
              { name: "unused_tool", tokens: 200 },
            ]
          : [{ name: "search", tokens: 150 }],
      attributes: {},
    });

    currentTime += 200;
    spans.push({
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
    });

    if (hasLoop && loopCount < 3) {
      loopCount++;
    } else if (loopCount > 0) {
      hasLoop = false;
      loopCount = 0;
    }
  }

  spans[0].endTime = currentTime + 1000;

  return {
    traceId,
    projectId: "proj_wasteful",
    spans,
    taskType: "research",
    outcome: rng.next() < 0.9 ? "success" : "failure",
    outcomeSource: "sdk",
  };
}

function generateTraces(outputPath, config) {
  const rng = new SeededRandom(config.seed || 42);
  const stream = fs.createWriteStream(outputPath);

  for (let i = 0; i < config.traceCount; i++) {
    const trace = generateTrace(`tr_${i.toString().padStart(6, "0")}`, config, rng);
    stream.write(JSON.stringify(trace) + "\n");

    if ((i + 1) % 10 === 0) {
      console.log(`Generated ${i + 1}/${config.traceCount} traces`);
    }
  }

  stream.end();
  return new Promise((resolve) => stream.on("finish", resolve));
}

async function main() {
  const wastefulConfig = {
    traceCount: 100,
    spansPerTrace: 50,
    loopRate: 0.3,
    uncachedPrefixRate: 0.25,
    unusedToolsRate: 0.2,
    retryStormRate: 0.15,
    seed: 42,
  };

  const cleanConfig = {
    traceCount: 100,
    spansPerTrace: 50,
    loopRate: 0,
    uncachedPrefixRate: 0,
    unusedToolsRate: 0,
    retryStormRate: 0,
    seed: 42,
  };

  console.log("Generating wasteful-agent.jsonl...");
  await generateTraces("wasteful-agent.jsonl", wastefulConfig);
  console.log("Generated wasteful-agent.jsonl");

  console.log("\nGenerating clean-agent.jsonl...");
  await generateTraces("clean-agent.jsonl", cleanConfig);
  console.log("Generated clean-agent.jsonl");
}

main().catch(console.error);
