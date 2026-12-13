export default function OtlpDocs() {
  return (
    <article className="space-y-6">
      <h1>OpenTelemetry JSON</h1>
      <p>
        POST an OTLP JSON <code>resourceSpans</code> batch to <code>/v1/otlp/v1/traces</code> with a
        project ingest key, using the Bearer authorization header and the application/json content
        type.
      </p>
      <p>
        The key selects the destination project. The worker preserves trace identifiers, span
        relationships, timestamps, and error state. The current mapper imports generic spans. Use
        native ingest for model usage and tool evidence needed by the waste detectors.
      </p>
      <p>
        HTTP 202 means the spans were queued. This endpoint also accepts OTLP Protobuf via HTTP with
        the <code>application/x-protobuf</code> content type.
      </p>
    </article>
  );
}
