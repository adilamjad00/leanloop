/**
 * Convert OpenTelemetry trace format to LeanLoop native spans.
 * Handles both protobuf and JSON OTLP formats.
 */

export interface OtlpSpan {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  name: string;
  kind?: number; // 0=UNSPECIFIED, 1=INTERNAL, 2=SERVER, 3=CLIENT, 4=PRODUCER, 5=CONSUMER
  startTimeUnixNano: string;
  endTimeUnixNano: string;
  attributes?: Record<string, unknown>;
  status?: {
    code: number;
    message?: string;
  };
  events?: Array<{
    timeUnixNano: string;
    name: string;
    attributes?: Record<string, unknown>;
  }>;
}

export interface OtlpBatch {
  resourceSpans: Array<{
    resource?: {
      attributes?: Array<{
        key: string;
        value: {
          stringValue?: string;
          intValue?: string;
        };
      }>;
    };
    scopeSpans: Array<{
      spans: OtlpSpan[];
    }>;
  }>;
}

function kindToString(kind: number): string {
  const kinds: Record<number, string> = {
    0: "internal",
    1: "internal",
    2: "server",
    3: "client",
    4: "producer",
    5: "consumer",
  };
  return kinds[kind] || "internal";
}

function statusToString(code: number): string {
  const statuses: Record<number, string> = {
    0: "unset",
    1: "ok",
    2: "error",
  };
  return statuses[code] || "ok";
}

function nanoToMs(nanoStr: string): number {
  return Math.floor(parseInt(nanoStr, 10) / 1_000_000);
}

export function mapOtlpToNative(batch: OtlpBatch): Array<{
  projectId: string;
  traceId: string;
  spans: Array<{
    spanId: string;
    parentSpanId: string | null;
    kind: string;
    name: string;
    startTime: string;
    endTime: string;
    status: string;
    attributes?: Record<string, unknown>;
  }>;
}> {
  const traces = new Map<
    string,
    {
      projectId: string;
      traceId: string;
      spans: Array<{
        spanId: string;
        parentSpanId: string | null;
        kind: string;
        name: string;
        startTime: string;
        endTime: string;
        status: string;
        attributes?: Record<string, unknown>;
      }>;
    }
  >();

  for (const resourceSpan of batch.resourceSpans) {
    // Extract project ID from resource attributes
    let projectId = "unknown";
    if (resourceSpan.resource?.attributes) {
      const projectAttr = resourceSpan.resource.attributes.find(
        (a) => a.key === "service.name",
      );
      if (projectAttr?.value?.stringValue) {
        projectId = projectAttr.value.stringValue;
      }
    }

    for (const scopeSpan of resourceSpan.scopeSpans) {
      for (const span of scopeSpan.spans) {
        const key = `${projectId}:${span.traceId}`;

        if (!traces.has(key)) {
          traces.set(key, {
            projectId,
            traceId: span.traceId,
            spans: [],
          });
        }

        traces.get(key)!.spans.push({
          spanId: span.spanId,
          parentSpanId: span.parentSpanId || null,
          kind: kindToString(span.kind || 0),
          name: span.name,
          startTime: new Date(nanoToMs(span.startTimeUnixNano)).toISOString(),
          endTime: new Date(nanoToMs(span.endTimeUnixNano)).toISOString(),
          status: span.status ? statusToString(span.status.code) : "ok",
          attributes: span.attributes,
        });
      }
    }
  }

  return Array.from(traces.values());
}
