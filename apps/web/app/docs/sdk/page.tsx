export default function SDKDocs() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">TypeScript SDK</h1>
        <p className="text-lg text-muted-foreground">
          Native integration for Node.js and browser environments
        </p>
      </div>

      <div className="bg-muted rounded-lg p-6 font-mono text-sm">
        <div className="text-green-600">$ npm install @leanloop/sdk</div>
      </div>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Quickstart</h2>
        <div className="bg-muted rounded-lg p-4 overflow-x-auto">
          <pre>{`import { LeanLoopClient } from '@leanloop/sdk';

const client = new LeanLoopClient({
  apiKey: process.env.LEANLOOP_API_KEY,
  projectId: process.env.LEANLOOP_PROJECT_ID,
});

// Wrap your agent or LLM call
const response = await client.withTracing(async (trace) => {
  const llmSpan = trace.startSpan('llm.openai.chat');

  const result = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [...],
  });

  llmSpan.end({
    model: result.model,
    inputTokens: result.usage.prompt_tokens,
    outputTokens: result.usage.completion_tokens,
  });

  return result;
});

// Outcome binding (optional, for late result)
await client.recordOutcome(traceId, 'success');`}</pre>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Features</h2>
        <ul className="space-y-2 text-muted-foreground">
          <li>
            <strong>Never throws:</strong> SDK errors don't interrupt your application
          </li>
          <li>
            <strong>Non-blocking:</strong> Traces sent asynchronously in background
          </li>
          <li>
            <strong>Redaction:</strong> Built-in redaction for PII and secrets
          </li>
          <li>
            <strong>OpenAI wrapper:</strong> Drop-in replacement for OpenAI client
          </li>
          <li>
            <strong>Batch export:</strong> Efficient batching reduces network overhead
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">OpenAI Wrapper</h2>
        <p className="text-muted-foreground">
          Drop-in replacement that automatically captures all LLM metrics:
        </p>
        <div className="bg-muted rounded-lg p-4 overflow-x-auto">
          <pre>{`import { OpenAIClient } from '@leanloop/sdk/openai';

const openai = new OpenAIClient({
  apiKey: process.env.OPENAI_API_KEY,
  leanLoopClient: client, // auto-tracing enabled
});

// Automatically traced
const response = await openai.chat.completions.create({
  model: 'gpt-4',
  messages: [{ role: 'user', content: 'Help me...' }],
});`}</pre>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Redaction</h2>
        <p className="text-muted-foreground">
          Configure what data is redacted before sending to LeanLoop:
        </p>
        <div className="bg-muted rounded-lg p-4 overflow-x-auto">
          <pre>{`const client = new LeanLoopClient({
  apiKey: process.env.LEANLOOP_API_KEY,
  projectId: process.env.LEANLOOP_PROJECT_ID,
  redaction: {
    paths: ['user.email', 'payload.credit_card'],
    patterns: [
      { name: 'email', pattern: /[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}/gi },
      { name: 'phone', pattern: /\\d{3}-\\d{3}-\\d{4}/g },
    ],
  },
});`}</pre>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Configuration</h2>
        <table className="w-full text-sm">
          <tbody className="divide-y">
            <tr className="divide-x">
              <td className="p-3 font-mono">apiKey</td>
              <td className="p-3 text-muted-foreground">Your LeanLoop API key (required)</td>
            </tr>
            <tr className="divide-x">
              <td className="p-3 font-mono">projectId</td>
              <td className="p-3 text-muted-foreground">Your project ID (required)</td>
            </tr>
            <tr className="divide-x">
              <td className="p-3 font-mono">endpoint</td>
              <td className="p-3 text-muted-foreground">
                Custom API endpoint (default: https://api.leanloop.dev)
              </td>
            </tr>
            <tr className="divide-x">
              <td className="p-3 font-mono">batchSize</td>
              <td className="p-3 text-muted-foreground">Traces per batch (default: 100)</td>
            </tr>
            <tr className="divide-x">
              <td className="p-3 font-mono">flushInterval</td>
              <td className="p-3 text-muted-foreground">
                Max ms between flushes (default: 5000)
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="bg-blue-50 dark:bg-blue-950 rounded-lg p-6 space-y-2">
        <h3 className="font-semibold">💡 Best Practices</h3>
        <ul className="space-y-1 text-sm text-muted-foreground">
          <li>• Initialize the client once at app startup</li>
          <li>• Always call client.shutdown() on app exit for graceful flush</li>
          <li>• Use the OpenAI wrapper for automatic instrumentation</li>
          <li>• Configure redaction to match your data sensitivity</li>
        </ul>
      </section>
    </div>
  );
}
