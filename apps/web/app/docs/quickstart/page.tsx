import Link from "next/link";

export default function QuickstartDocs() {
  return (
    <article className="space-y-6">
      <h1>Quickstart</h1>
      <p>Send a trace, then check its result in the dashboard.</p>
      <section>
        <h2>1. Sign in and create an ingest key</h2>
        <p>
          Ask your workspace administrator for a one-time code. Sign in, open Settings, and create
          an ingest key for your project.
        </p>
      </section>
      <section>
        <h2>2. Send a native trace</h2>
        <p>
          POST JSON to <code>/v1/ingest/spans</code> with{" "}
          <code>Authorization: Bearer YOUR_PROJECT_KEY</code>. Use ISO 8601 timestamps and a unique
          trace ID.
        </p>
        <pre>
          {JSON.stringify(
            {
              sdk: { name: "quickstart", version: "1" },
              spans: [
                {
                  traceId: "example-1",
                  spanId: "root",
                  kind: "agent",
                  name: "example",
                  startTime: "2026-01-01T12:00:00.000Z",
                  endTime: "2026-01-01T12:00:01.000Z",
                  status: "ok",
                },
              ],
            },
            null,
            2,
          )}
        </pre>
        <p>
          HTTP 202 means the API queued the batch. Open <Link href="/dashboard/traces">Traces</Link>{" "}
          after the worker processes it.
        </p>
      </section>
      <section>
        <h2>Other ways to start</h2>
        <ul>
          <li>
            <Link href="/docs/sdk">TypeScript SDK</Link>
          </li>
          <li>
            <Link href="/docs/otlp">OpenTelemetry JSON</Link>
          </li>
          <li>
            <Link href="/docs/cli">Offline CLI audit</Link>
          </li>
        </ul>
      </section>
    </article>
  );
}
