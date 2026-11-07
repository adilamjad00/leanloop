import { createHash } from "node:crypto";

export function stableStringify(obj: unknown): string {
  return JSON.stringify(obj, (_key, value) => {
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      const sorted: Record<string, unknown> = {};
      const keys = Object.keys(value).sort();
      for (const key of keys) {
        sorted[key] = value[key as keyof typeof value];
      }
      return sorted;
    }
    return value;
  });
}

export function sha256(data: string): string {
  return createHash("sha256").update(data).digest("hex");
}

export function hashJson(obj: unknown): string {
  return sha256(stableStringify(obj));
}

export interface NormalizedMessageForHash {
  role: string;
  content: string;
}

export function normalizeMessage(msg: unknown): NormalizedMessageForHash | null {
  if (
    typeof msg === "object" &&
    msg !== null &&
    "role" in msg &&
    "content" in msg &&
    typeof (msg as Record<string, unknown>).role === "string" &&
    typeof (msg as Record<string, unknown>).content === "string"
  ) {
    const { role, content } = msg as Record<string, unknown>;
    return {
      role: (role as string).trim(),
      content: String(content).trim().replace(/\s+/g, " "),
    };
  }
  return null;
}

export function normalizeMessages(messages: unknown[]): NormalizedMessageForHash[] {
  if (!Array.isArray(messages)) {
    return [];
  }

  return messages
    .map((msg) => normalizeMessage(msg))
    .filter((msg): msg is NormalizedMessageForHash => msg !== null);
}

export function dropVolatileFields(obj: unknown): unknown {
  if (typeof obj !== "object" || obj === null) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => dropVolatileFields(item));
  }

  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (!["id", "timestamp", "createdAt", "updatedAt", "requestId"].includes(key)) {
      result[key] = dropVolatileFields(value);
    }
  }
  return result;
}

export function hashMessages(messages: NormalizedMessageForHash[]): string[] {
  return messages.map((msg) => hashJson(msg));
}
