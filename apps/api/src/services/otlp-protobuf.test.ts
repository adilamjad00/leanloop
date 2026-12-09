import { describe, expect, it } from "vitest";
import { decodeOtlpProtobuf } from "./otlp-protobuf";

function varint(value: number): Buffer {
  const bytes: number[] = [];
  let next = value;
  while (next > 0x7f) {
    bytes.push((next & 0x7f) | 0x80);
    next >>>= 7;
  }
  bytes.push(next);
  return Buffer.from(bytes);
}

function field(number: number, wire: number, payload: Buffer): Buffer {
  return Buffer.concat([varint((number << 3) | wire), payload]);
}

function lengthField(number: number, payload: Buffer): Buffer {
  return field(number, 2, Buffer.concat([varint(payload.length), payload]));
}

function stringField(number: number, value: string): Buffer {
  return lengthField(number, Buffer.from(value, "utf8"));
}

function uintField(number: number, value: number): Buffer {
  return field(number, 0, varint(value));
}

function fixedField(number: number, value: bigint): Buffer {
  const payload = Buffer.alloc(8);
  payload.writeBigUInt64LE(value);
  return field(number, 1, payload);
}

function anyString(value: string): Buffer {
  return stringField(1, value);
}

function attribute(key: string, value: Buffer): Buffer {
  return Buffer.concat([stringField(1, key), lengthField(2, value)]);
}

function status(code: number): Buffer {
  return uintField(3, code);
}

function buildSpan() {
  const traceId = Buffer.from("0123456789abcdef0123456789abcdef", "hex");
  const spanId = Buffer.from("fedcba9876543210", "hex");
  return Buffer.concat([
    lengthField(1, traceId),
    lengthField(2, spanId),
    stringField(5, "planner"),
    uintField(6, 1),
    fixedField(7, 1_700_000_000_000_000_000n),
    fixedField(8, 1_700_000_001_500_000_000n),
    lengthField(9, attribute("gen_ai.usage.input_tokens", anyString("120"))),
    lengthField(9, attribute("service.name", anyString("support-agent"))),
    lengthField(15, status(2)),
  ]);
}

function buildRequest(): Buffer {
  const span = buildSpan();
  const scopeSpans = lengthField(2, span);
  // ResourceSpans.resource (1) wraps a Resource whose field 1 holds KeyValues.
  const resource = lengthField(
    1,
    lengthField(1, attribute("service.name", anyString("support-agent"))),
  );
  const resourceSpans = Buffer.concat([resource, lengthField(2, scopeSpans)]);
  return lengthField(1, resourceSpans);
}

describe("decodeOtlpProtobuf", () => {
  it("decodes trace ids, timestamps, attributes and status", () => {
    const batch = decodeOtlpProtobuf(buildRequest());
    expect(batch.resourceSpans).toHaveLength(1);
    const decoded = batch.resourceSpans[0]?.scopeSpans[0]?.spans[0];
    expect(decoded?.traceId).toBe("0123456789abcdef0123456789abcdef");
    expect(decoded?.spanId).toBe("fedcba9876543210");
    expect(decoded?.name).toBe("planner");
    expect(decoded?.kind).toBe(1);
    expect(decoded?.startTimeUnixNano).toBe("1700000000000000000");
    expect(decoded?.endTimeUnixNano).toBe("1700000001500000000");
    expect(decoded?.attributes?.["gen_ai.usage.input_tokens"]).toBe("120");
    expect(decoded?.status?.code).toBe(2);
  });

  it("skips unknown fields and empty payloads", () => {
    const withUnknown = Buffer.concat([uintField(99, 7), buildRequest()]);
    expect(decodeOtlpProtobuf(withUnknown).resourceSpans).toHaveLength(1);
    expect(decodeOtlpProtobuf(Buffer.alloc(0)).resourceSpans).toEqual([]);
  });

  it("rejects a truncated payload", () => {
    expect(() => decodeOtlpProtobuf(Buffer.from([0x0a, 0x05, 0x01]))).toThrow();
  });
});
