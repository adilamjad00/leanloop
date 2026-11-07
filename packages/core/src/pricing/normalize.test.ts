import { describe, expect, it } from "vitest";

import { getAllModels, getModelInfo, normalizeModelId } from "./normalize";

describe("normalize", () => {
  describe("normalizeModelId", () => {
    it("returns null for empty input", () => {
      expect(normalizeModelId("")).toBeNull();
      expect(normalizeModelId(undefined)).toBeNull();
      expect(normalizeModelId("   ")).toBeNull();
    });

    it("normalizes exact model IDs", () => {
      expect(normalizeModelId("claude-opus-5-5")).toBe("claude-opus-5-5");
      expect(normalizeModelId("gpt-4o")).toBe("gpt-4o");
      expect(normalizeModelId("gemini-2-flash")).toBe("gemini-2-flash");
    });

    it("normalizes aliases", () => {
      expect(normalizeModelId("claude-opus-latest")).toBe("claude-opus-5-5");
      expect(normalizeModelId("gpt-4-omni")).toBe("gpt-4o");
      expect(normalizeModelId("gemini-1.5-flash")).toBe("gemini-1-5-flash");
    });

    it("handles provider prefixes", () => {
      expect(normalizeModelId("anthropic/claude-opus-5-5")).toBe("claude-opus-5-5");
      expect(normalizeModelId("openai/gpt-4o")).toBe("gpt-4o");
      expect(normalizeModelId("google/gemini-2-flash")).toBe("gemini-2-flash");
    });

    it("handles case insensitivity", () => {
      expect(normalizeModelId("CLAUDE-OPUS-5-5")).toBe("claude-opus-5-5");
      expect(normalizeModelId("GPT-4O")).toBe("gpt-4o");
    });

    it("handles underscores to dashes conversion", () => {
      expect(normalizeModelId("claude_opus_5_5")).toBe("claude-opus-5-5");
      expect(normalizeModelId("gpt_4o")).toBe("gpt-4o");
    });

    it("returns null for unknown models", () => {
      expect(normalizeModelId("unknown-model-xyz")).toBeNull();
      expect(normalizeModelId("fake-gpt-99")).toBeNull();
    });

    it("combines multiple transformations", () => {
      expect(normalizeModelId("ANTHROPIC/CLAUDE_OPUS_LATEST")).toBe("claude-opus-5-5");
      expect(normalizeModelId("OpenAI/GPT_4_OMNI")).toBe("gpt-4o");
    });
  });

  describe("getModelInfo", () => {
    it("returns model info for known models", () => {
      const info = getModelInfo("claude-opus-5-5");
      expect(info).toBeDefined();
      expect(info?.provider).toBe("anthropic");
      expect(info?.tier).toBe("premium");
      expect(info?.input).toBeGreaterThan(0);
    });

    it("returns null for unknown models", () => {
      expect(getModelInfo("unknown-model")).toBeNull();
    });

    it("includes pricing for all models", () => {
      const info = getModelInfo("gpt-4o");
      expect(info?.input).toBeGreaterThan(0);
      expect(info?.output).toBeGreaterThan(0);
      expect(info?.cacheRead).toBeGreaterThan(0);
      expect(info?.cacheWrite).toBeGreaterThan(0);
    });

    it("includes effective date", () => {
      const info = getModelInfo("claude-opus-5-5");
      expect(info?.effectiveFrom).toBeDefined();
      if (info?.effectiveFrom) {
        expect(new Date(info.effectiveFrom).getTime()).toBeGreaterThan(0);
      }
    });
  });

  describe("getAllModels", () => {
    it("returns all models", () => {
      const all = getAllModels();
      expect(all.length).toBeGreaterThan(0);
    });

    it("includes models from all providers", () => {
      const all = getAllModels();
      const providers = new Set(all.map((m) => m.provider));
      expect(providers.has("anthropic")).toBe(true);
      expect(providers.has("openai")).toBe(true);
      expect(providers.has("google")).toBe(true);
    });

    it("includes models from all tiers", () => {
      const all = getAllModels();
      const tiers = new Set(all.map((m) => m.tier));
      expect(tiers.has("premium")).toBe(true);
      expect(tiers.has("standard")).toBe(true);
      expect(tiers.has("economy")).toBe(true);
    });
  });
});
