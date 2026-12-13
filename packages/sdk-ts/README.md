# @leanloop/sdk

TypeScript SDK for LeanLoop. Instrument an agent once and stream span-level
traces to LeanLoop without blocking user requests.

## Install

```bash
pnpm add @leanloop/sdk
```

## Usage

```ts
import { LeanLoopClient } from "@leanloop/sdk";

const leanloop = new LeanLoopClient({
  apiKey: process.env.LEANLOOP_API_KEY!,
  projectId: process.env.LEANLOOP_PROJECT_ID!,
});

const result = await leanloop.trace(
  { taskType: "refund_request", agent: "atlas" },
  async () => refundAgent.invoke(input),
);

await leanloop.shutdown();
```

The client batches spans, applies redaction rules before sending, and swallows
network errors so instrumentation never throws into your application.

## OpenAI wrapper

```ts
import { wrapOpenAI } from "@leanloop/sdk/openai";
```

## Links

- Product and docs: <https://leanloop7.vercel.app>
- Repository: <https://github.com/adilamjad00/leanloop>

## License

MIT
