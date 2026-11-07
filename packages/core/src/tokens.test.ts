import { describe, expect, it } from "vitest";

import { approximateTokens, countTokens, countToolDefTokens } from "./tokens";

describe("tokens", () => {
  describe("approximateTokens", () => {
    it("estimates tokens as length / 4", () => {
      expect(approximateTokens("hello")).toBe(Math.ceil(5 / 4));
      expect(approximateTokens("a".repeat(100))).toBe(Math.ceil(100 / 4));
    });

    it("handles empty string", () => {
      expect(approximateTokens("")).toBe(0);
    });

    it("handles non-string input", () => {
      expect(approximateTokens(null as unknown as string)).toBe(0);
      expect(approximateTokens(undefined as unknown as string)).toBe(0);
    });

    it("rounds up", () => {
      expect(approximateTokens("a")).toBe(1);
      expect(approximateTokens("ab")).toBe(1);
      expect(approximateTokens("abcde")).toBe(2);
    });
  });

  describe("countTokens", () => {
    it("handles null and undefined", () => {
      expect(countTokens(null)).toBe(0);
      expect(countTokens(undefined)).toBe(0);
    });

    it("uses approximateTokens for non-GPT models", () => {
      const text = "hello world";
      expect(countTokens(text, "claude-3-sonnet")).toBe(approximateTokens(text));
      expect(countTokens(text, "gpt2")).toBe(approximateTokens(text));
    });

    it("uses approximateTokens when no model specified", () => {
      const text = "test text";
      expect(countTokens(text)).toBe(approximateTokens(text));
    });
  });

  describe("countToolDefTokens", () => {
    it("sums tokens from tool definitions", () => {
      const toolDefs = [
        { name: "search", description: "Search the web" },
        { name: "calculate", description: "Do math" },
      ];
      const result = countToolDefTokens(toolDefs);
      expect(result).toBeGreaterThan(0);
    });

    it("handles empty array", () => {
      expect(countToolDefTokens([])).toBe(0);
    });

    it("handles non-array input", () => {
      expect(countToolDefTokens(null as unknown)).toBe(0);
      expect(countToolDefTokens(undefined as unknown)).toBe(0);
      expect(countToolDefTokens("not array" as unknown)).toBe(0);
    });

    it("handles non-object tools", () => {
      const toolDefs = [
        { name: "search" },
        "invalid",
        123,
        null,
        { name: "calculate" },
      ] as unknown[];
      const result = countToolDefTokens(toolDefs as unknown as Record<string, unknown>[]);
      expect(result).toBeGreaterThan(0);
    });
  });
});
