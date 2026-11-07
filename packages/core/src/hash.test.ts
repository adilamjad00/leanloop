import { describe, expect, it } from "vitest";

import {
  hashJson,
  hashMessages,
  normalizeMessage,
  normalizeMessages,
  sha256,
  stableStringify,
} from "./hash";

describe("hash", () => {
  describe("stableStringify", () => {
    it("sorts object keys consistently", () => {
      const obj1 = { b: 2, a: 1, c: 3 };
      const obj2 = { a: 1, c: 3, b: 2 };
      expect(stableStringify(obj1)).toBe(stableStringify(obj2));
    });

    it("handles nested objects", () => {
      const obj1 = { nested: { b: 2, a: 1 } };
      const obj2 = { nested: { a: 1, b: 2 } };
      expect(stableStringify(obj1)).toBe(stableStringify(obj2));
    });

    it("handles arrays", () => {
      const obj = { arr: [1, 2, 3] };
      const result = stableStringify(obj);
      expect(result).toContain("[1,2,3]");
    });

    it("handles null and undefined", () => {
      expect(stableStringify({ a: null })).toContain("null");
      // JSON.stringify omits undefined values
      expect(stableStringify({ a: undefined })).toBe("{}");
    });
  });

  describe("sha256", () => {
    it("produces consistent hash for same input", () => {
      const hash1 = sha256("test");
      const hash2 = sha256("test");
      expect(hash1).toBe(hash2);
    });

    it("produces different hash for different input", () => {
      const hash1 = sha256("test1");
      const hash2 = sha256("test2");
      expect(hash1).not.toBe(hash2);
    });

    it("produces hex string of length 64", () => {
      const hash = sha256("test");
      expect(hash).toMatch(/^[a-f0-9]{64}$/);
    });
  });

  describe("hashJson", () => {
    it("produces same hash for equivalent objects", () => {
      const obj1 = { b: 2, a: 1 };
      const obj2 = { a: 1, b: 2 };
      expect(hashJson(obj1)).toBe(hashJson(obj2));
    });

    it("produces different hash for different objects", () => {
      const hash1 = hashJson({ a: 1 });
      const hash2 = hashJson({ a: 2 });
      expect(hash1).not.toBe(hash2);
    });
  });

  describe("normalizeMessage", () => {
    it("normalizes valid message", () => {
      const msg = { role: "user", content: "  hello  world  " };
      const normalized = normalizeMessage(msg);
      expect(normalized).toEqual({
        role: "user",
        content: "hello world",
      });
    });

    it("returns null for invalid message", () => {
      expect(normalizeMessage({ role: "user" })).toBeNull();
      expect(normalizeMessage({ content: "test" })).toBeNull();
      expect(normalizeMessage("not an object")).toBeNull();
      expect(normalizeMessage(null)).toBeNull();
    });

    it("trims whitespace", () => {
      const msg = { role: "  user  ", content: "  test  " };
      const normalized = normalizeMessage(msg);
      expect(normalized?.role).toBe("user");
      expect(normalized?.content).toBe("test");
    });

    it("collapses multiple whitespace", () => {
      const msg = { role: "user", content: "hello    world    test" };
      const normalized = normalizeMessage(msg);
      expect(normalized?.content).toBe("hello world test");
    });
  });

  describe("normalizeMessages", () => {
    it("filters invalid messages", () => {
      const messages = [
        { role: "user", content: "hello" },
        { role: "assistant" },
        { content: "test" },
        { role: "user", content: "world" },
      ] as unknown[];
      const normalized = normalizeMessages(messages);
      expect(normalized).toHaveLength(2);
      expect(normalized[0]?.content).toBe("hello");
      expect(normalized[1]?.content).toBe("world");
    });

    it("returns empty array for non-array input", () => {
      const nullInput = null as unknown;
      const stringInput = "not array" as unknown;
      expect(normalizeMessages(nullInput as unknown[])).toEqual([]);
      expect(normalizeMessages(stringInput as unknown[])).toEqual([]);
    });
  });

  describe("hashMessages", () => {
    it("produces consistent hashes for messages", () => {
      const msg1 = { role: "user", content: "hello" };
      const msg2 = { role: "user", content: "hello" };
      const normalized1 = normalizeMessage(msg1);
      const normalized2 = normalizeMessage(msg2);
      if (normalized1 !== null && normalized2 !== null) {
        const hash1 = hashMessages([normalized1]);
        const hash2 = hashMessages([normalized2]);
        expect(hash1[0]).toBe(hash2[0]);
      }
    });

    it("produces different hashes for different messages", () => {
      const msg1 = { role: "user", content: "hello" };
      const msg2 = { role: "user", content: "world" };
      const normalized1 = normalizeMessage(msg1);
      const normalized2 = normalizeMessage(msg2);
      if (normalized1 !== null && normalized2 !== null) {
        const hash1 = hashMessages([normalized1]);
        const hash2 = hashMessages([normalized2]);
        expect(hash1[0]).not.toBe(hash2[0]);
      }
    });
  });
});
