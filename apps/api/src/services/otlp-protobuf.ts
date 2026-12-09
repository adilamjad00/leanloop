import type { OtlpBatch, OtlpSpan } from "./otlp-mapper";

/**
 * Minimal OTLP/protobuf decoder for ExportTraceServiceRequest.
 *
 * The protobuf wire format is simple and stable, so a focused reader avoids a
 * new runtime dependency. It supports every field LeanLoop reads: ids, name,
 * kind, timestamps, attributes and status. Unknown fields are skipped.
 */

export interface ProtoReader {
  buffer: Buffer;
  offset: number;
}

function varint(reader: ProtoReader): number {
  let result = 0;
  let shift = 0;
  while (reader.offset < reader.buffer.length) {
    const byte = reader.buffer[reader.offset] ?? 0;
    reader.offset += 1;
    result += (byte & 0x7f) * 2 ** shift;
    if ((byte & 0x80) === 0) return result;
    shift += 7;
    if (shift > 63) throw new Error("Invalid protobuf varint");
  }
  throw new Error("Truncated protobuf varint");
}

function tag(reader: ProtoReader): { field: number; wire: number } {
  const key = varint(reader);
  return { field: key >>> 3, wire: key & 0x7 };
}

function bytes(reader: ProtoReader): Buffer {
  const length = varint(reader);
  const end = reader.offset + length;
  if (end > reader.buffer.length) throw new Error("Truncated protobuf field");
  const value = reader.buffer.subarray(reader.offset, end);
  reader.offset = end;
  return value;
}

function skip(reader: ProtoReader, wire: number): void {
  if (wire === 0) {
    varint(reader);
    return;
  }
  if (wire === 1) {
    reader.offset += 8;
    return;
  }
  if (wire === 2) {
    bytes(reader);
    return;
  }
  if (wire === 5) {
    reader.offset += 4;
    return;
  }
  throw new Error(`Unsupported protobuf wire type ${wire}`);
}

function fixed64(reader: ProtoReader): bigint {
  if (reader.offset + 8 > reader.buffer.length) throw new Error("Truncated fixed64");
  const value = reader.buffer.readBigUInt64LE(reader.offset);
  reader.offset += 8;
  return value;
}

function double(reader: ProtoReader): number {
  if (reader.offset + 8 > reader.buffer.length) throw new Error("Truncated double");
  const value = reader.buffer.readDoubleLE(reader.offset);
  reader.offset += 8;
  return value;
}

function anyValue(reader: ProtoReader): unknown {
  let value: unknown = null;
  while (reader.offset < reader.buffer.length) {
    const { field, wire } = tag(reader);
    if (field === 1 && wire === 2) value = bytes(reader).toString("utf8");
    else if (field === 2 && wire === 0) value = varint(reader) !== 0;
    else if (field === 3 && wire === 0) value = varint(reader);
    else if (field === 4 && wire === 1) value = double(reader);
    else if (field === 5 && wire === 2) {
      const inner: ProtoReader = { buffer: bytes(reader), offset: 0 };
      const list: unknown[] = [];
      while (inner.offset < inner.buffer.length) {
        const item = tag(inner);
        if (item.field === 1 && item.wire === 2) {
          list.push(anyValue({ buffer: bytes(inner), offset: 0 }));
        } else skip(inner, item.wire);
      }
      value = list;
    } else if (field === 6 && wire === 2) {
      const inner: ProtoReader = { buffer: bytes(reader), offset: 0 };
      const map: Record<string, unknown> = {};
      while (inner.offset < inner.buffer.length) {
        const entry = keyValue(inner);
        if (entry) map[entry.key] = entry.value;
      }
      value = map;
    } else if (field === 7 && wire === 2) value = bytes(reader).toString("utf8");
    else skip(reader, wire);
  }
  return value;
}

function keyValue(reader: ProtoReader): { key: string; value: unknown } | null {
  let key = "";
  let value: unknown = null;
  while (reader.offset < reader.buffer.length) {
    const { field, wire } = tag(reader);
    if (field === 1 && wire === 2) key = bytes(reader).toString("utf8");
    else if (field === 2 && wire === 2) {
      value = anyValue({ buffer: bytes(reader), offset: 0 });
    } else skip(reader, wire);
  }
  return key ? { key, value } : null;
}

function attributes(reader: ProtoReader): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  while (reader.offset < reader.buffer.length) {
    const { field, wire } = tag(reader);
    if (field === 1 && wire === 2) {
      const entry = keyValue({ buffer: bytes(reader), offset: 0 });
      if (entry) result[entry.key] = entry.value;
    } else skip(reader, wire);
  }
  return result;
}

function span(reader: ProtoReader): OtlpSpan {
  const result: OtlpSpan = {
    traceId: "",
    spanId: "",
    name: "",
    startTimeUnixNano: "0",
    endTimeUnixNano: "0",
    attributes: {},
    status: { code: 0 },
  };
  while (reader.offset < reader.buffer.length) {
    const { field, wire } = tag(reader);
    if (field === 1 && wire === 2) result.traceId = bytes(reader).toString("hex");
    else if (field === 2 && wire === 2) result.spanId = bytes(reader).toString("hex");
    else if (field === 4 && wire === 2) result.parentSpanId = bytes(reader).toString("hex");
    else if (field === 5 && wire === 2) result.name = bytes(reader).toString("utf8");
    else if (field === 6 && wire === 0) result.kind = varint(reader);
    else if (field === 7 && wire === 1) result.startTimeUnixNano = fixed64(reader).toString();
    else if (field === 8 && wire === 1) result.endTimeUnixNano = fixed64(reader).toString();
    else if (field === 9 && wire === 2) {
      const entry = keyValue({ buffer: bytes(reader), offset: 0 });
      if (entry) {
        if (!result.attributes) result.attributes = {};
        result.attributes[entry.key] = entry.value;
      }
    } else if (field === 15 && wire === 2) {
      const status: ProtoReader = { buffer: bytes(reader), offset: 0 };
      let code = 0;
      while (status.offset < status.buffer.length) {
        const item = tag(status);
        if (item.field === 3 && item.wire === 0) code = varint(status);
        else if (item.field === 2 && item.wire === 2) {
          result.status = { code, message: bytes(status).toString("utf8") };
        } else skip(status, item.wire);
      }
      result.status = { ...result.status, code };
    } else skip(reader, wire);
  }
  return result;
}

function scopeSpans(reader: ProtoReader, spans: OtlpSpan[]): void {
  while (reader.offset < reader.buffer.length) {
    const { field, wire } = tag(reader);
    if (field === 2 && wire === 2) {
      spans.push(span({ buffer: bytes(reader), offset: 0 }));
    } else skip(reader, wire);
  }
}

function resourceSpans(reader: ProtoReader, batch: OtlpBatch): void {
  const resourceAttributes: Record<string, unknown> = {};
  const spans: OtlpSpan[] = [];
  while (reader.offset < reader.buffer.length) {
    const { field, wire } = tag(reader);
    if (field === 1 && wire === 2) {
      Object.assign(resourceAttributes, attributes({ buffer: bytes(reader), offset: 0 }));
    } else if (field === 2 && wire === 2) {
      scopeSpans({ buffer: bytes(reader), offset: 0 }, spans);
    } else skip(reader, wire);
  }
  batch.resourceSpans.push({
    resource: {
      attributes: Object.entries(resourceAttributes).map(([key, value]) => ({
        key,
        value: { stringValue: value === null ? undefined : String(value) },
      })),
    },
    scopeSpans: [{ spans }],
  });
}

/** Decode an OTLP protobuf ExportTraceServiceRequest into the JSON shape. */
export function decodeOtlpProtobuf(payload: Buffer): OtlpBatch {
  const batch: OtlpBatch = { resourceSpans: [] };
  const reader: ProtoReader = { buffer: payload, offset: 0 };
  while (reader.offset < payload.length) {
    const { field, wire } = tag(reader);
    if (field === 1 && wire === 2) {
      resourceSpans({ buffer: bytes(reader), offset: 0 }, batch);
    } else skip(reader, wire);
  }
  return batch;
}
