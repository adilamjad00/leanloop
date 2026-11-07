export default function QuickstartDocs() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">Quickstart</h1>
        <p className="text-lg text-muted-foreground">
          Get LeanLoop up and running in 5 minutes
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">1. Create an Account</h2>
        <p className="text-muted-foreground">
          Sign up at <code className="bg-muted px-2 py-1 rounded">leanloop.dev</code> with GitHub or Google.
          Create a workspace and a project.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">2. Generate an API Key</h2>
        <p className="text-muted-foreground">
          Go to Settings → API Keys → Create Key. Copy the key immediately (shown only once).
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">3. Choose Integration Method</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="border border-border rounded-lg p-4">
            <h3 className="font-semibold mb-2">📦 TypeScript SDK (Recommended)</h3>
            <p className="text-sm text-muted-foreground mb-3">
              Automatic instrumentation for Node.js apps and OpenAI integrations.
            </p>
            <code className="bg-muted text-xs px-2 py-1 rounded block">npm install @leanloop/sdk</code>
          </div>

          <div className="border border-border rounded-lg p-4">
            <h3 className="font-semibold mb-2">🔍 OpenTelemetry (Standard)</h3>
            <p className="text-sm text-muted-foreground mb-3">
              Language-agnostic, works with any framework.
            </p>
            <code className="bg-muted text-xs px-2 py-1 rounded block">POST /v1/otlp/v1/traces</code>
          </div>

          <div className="border border-border rounded-lg p-4">
            <h3 className="font-semibold mb-2">⚡ Native API</h3>
            <p className="text-sm text-muted-foreground mb-3">
              Direct REST API for custom implementations.
            </p>
            <code className="bg-muted text-xs px-2 py-1 rounded block">POST /v1/ingest/spans</code>
          </div>

          <div className="border border-border rounded-lg p-4">
            <h3 className="font-semibold mb-2">📄 File Upload</h3>
            <p className="text-sm text-muted-foreground mb-3">
              Upload pre-recorded trace files (JSONL format).
            </p>
            <code className="bg-muted text-xs px-2 py-1 rounded block">POST /v1/files/upload</code>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">4. Send Your First Trace</h2>
        <p className="text-muted-foreground mb-2">Using the TypeScript SDK:</p>
        <div className="bg-muted rounded-lg p-4 overflow-x-auto">
          <pre className="text-xs">{`import { LeanLoopClient } from '@leanloop/sdk';
import OpenAI from 'openai';

const client = new LeanLoopClient({
  apiKey: process.env.LEANLOOP_API_KEY,
  projectId: process.env.LEANLOOP_PROJECT_ID,
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Auto-traced LLM call
const response = await openai.chat.completions.create({
  model: 'gpt-4',
  messages: [
    { role: 'system', content: 'You are a helpful assistant.' },
    { role: 'user', content: 'What is the capital of France?' },
  ],
});

console.log(response.choices[0].message.content);

// Flush traces before exit
await client.shutdown();`}</pre>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">5. View Results</h2>
        <p className="text-muted-foreground">
          Go to your Dashboard → Findings. Within 30 seconds, LeanLoop will:
        </p>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>✓ Ingest your trace</li>
          <li>✓ Run 8 detectors</li>
          <li>✓ Calculate CPST (Cost Per Successful Task)</li>
          <li>✓ Display waste findings with cost impact</li>
          <li>✓ Generate LLM explanations</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">6. Understand Your Findings</h2>
        <p className="text-muted-foreground mb-3">Each finding shows:</p>
        <table className="w-full text-sm border border-border">
          <tbody className="divide-y">
            <tr className="divide-x bg-muted">
              <td className="p-2 font-semibold">Field</td>
              <td className="p-2 font-semibold">Meaning</td>
            </tr>
            <tr className="divide-x">
              <td className="p-2">Detector</td>
              <td className="p-2">Which pattern was detected</td>
            </tr>
            <tr className="divide-x">
              <td className="p-2">Occurrences</td>
              <td className="p-2">How many times this waste appears</td>
            </tr>
            <tr className="divide-x">
              <td className="p-2">Est. Savings</td>
              <td className="p-2">Estimated cost reduction if fixed</td>
            </tr>
            <tr className="divide-x">
              <td className="p-2">Confidence</td>
              <td className="p-2">High/Medium/Low certainty</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">7. Test a Fix</h2>
        <p className="text-muted-foreground mb-2">Go to Replay Lab → Create Experiment:</p>
        <ol className="space-y-2 text-sm text-muted-foreground list-decimal list-inside">
          <li>Select a finding to fix</li>
          <li>Choose a patch strategy (loop detection, prompt caching, etc.)</li>
          <li>Click "Test on Sample Traces"</li>
          <li>View verdict: Pass / Fail / Inconclusive</li>
          <li>See cost savings and outcome comparison</li>
        </ol>
      </section>

      <section className="bg-green-50 dark:bg-green-950 rounded-lg p-6 space-y-3">
        <h3 className="font-semibold">✅ Next Steps</h3>
        <ul className="space-y-1 text-sm text-muted-foreground">
          <li>• Read the <a href="/docs/detectors" className="text-primary hover:underline">Detectors</a> guide to understand each waste pattern</li>
          <li>• Set up <a href="/docs/sdk" className="text-primary hover:underline">SDK redaction</a> for sensitive data</li>
          <li>• Configure <a href="/docs/security" className="text-primary hover:underline">API keys</a> for different environments</li>
          <li>• Enable <a href="/docs/security" className="text-primary hover:underline">provider credentials</a> for fix recommendations</li>
        </ul>
      </section>
    </div>
  );
}
