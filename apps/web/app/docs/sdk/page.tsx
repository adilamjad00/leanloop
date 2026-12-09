export default function SDKDocs() {
  return (
    <article className="space-y-6">
      <h1>TypeScript SDK</h1>
      <p>
        Use the SDK from a Node.js service. Store the project’s ingest key in the service
        environment.
      </p>
      <pre>{`import { LeanLoopClient } from "@leanloop/sdk";

const client = new LeanLoopClient({
  apiKey: process.env.LEANLOOP_API_KEY!,
  projectId: process.env.LEANLOOP_PROJECT_ID!,
  baseUrl: "http://127.0.0.1:3001",
});

const started = new Date();
// Run the agent step here.
client.recordSpan({
  traceId: crypto.randomUUID(),
  spanId: crypto.randomUUID(),
  name: "agent.step",
  kind: "agent",
  startTime: started,
  endTime: new Date(),
  status: "ok",
});
await client.shutdown();`}</pre>
      <p>
        Use <code>flush()</code> to send the current batch, and <code>shutdown()</code> to stop the
        client’s timer and flush on exit.
      </p>
      <p>
        For OpenAI instrumentation, call <code>initLeanLoop</code> before passing your existing
        client to <code>wrapOpenAI</code>.
      </p>
    </article>
  );
}
