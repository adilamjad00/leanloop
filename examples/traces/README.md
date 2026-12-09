# Example Traces

Synthetic trace files for testing and demonstrating LeanLoop detectors.

## Files

- `wasteful-agent.jsonl`: ~5000 spans from 100 traces with intentional waste patterns
  - 30% loop rate (repeated LLM sequences)
  - 25% uncached prefix rate (repeated prompts without caching)
  - 20% unused tool definitions
  - 15% retry storm rate (error retry patterns)

- `clean-agent.jsonl`: ~5000 spans from 100 traces with no waste patterns
  - All waste rates set to 0%
  - Baseline performance of optimized agent

## Format

Both files are JSONL (JSON Lines): one trace per line, no extra newlines.

Each trace is a `TraceGraph`:
```ts
{
  traceId: string;
  projectId: string;
  spans: SpanNode[];
  taskType: string | null;
  outcome: "success" | "failure" | "unknown";
  outcomeSource: "sdk" | null;
}
```

## Generator

Run `generate.ts` to create new trace files with custom parameters:

```bash
npx ts-node generate.ts [output-file]
```

Wasteful traces (containing waste patterns):
```bash
npx ts-node generate.ts wasteful-agent.jsonl
```

Clean traces (no waste):
```bash
npx ts-node generate.ts clean-agent.jsonl
```

## Configuration

Edit `generate.ts` `DEFAULT_CONFIG` to adjust:
- `traceCount`: Number of traces (default: 100)
- `spansPerTrace`: Spans per trace (default: 50)
- `loopRate`: Probability of loop waste (0-1, default: 0.3 wasteful, 0 clean)
- `uncachedPrefixRate`: Probability of repeated prefix without cache (0-1)
- `unusedToolsRate`: Probability of unused tool definitions (0-1)
- `retryStormRate`: Probability of error retry patterns (0-1)
- `seed`: Reproducibility seed (default: 42)

All waste rates are 0 for clean traces, allowing direct comparison.

## Usage

Import traces in tests:
```ts
import * as fs from "fs";

const traces = fs
  .readFileSync("examples/traces/wasteful-agent.jsonl", "utf-8")
  .split("\n")
  .filter((line) => line.trim())
  .map((line) => JSON.parse(line));
```

Or use the CLI:
```bash
pnpm --filter leanloop build
node packages/cli/dist/cli.js audit examples/traces/wasteful-agent.jsonl
```
