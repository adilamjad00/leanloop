import { describe, expect, it } from "vitest";
import { type ReplayRequest, applyRecipe } from "./recipes";

const base: ReplayRequest = {
  model: "gpt-4o",
  max_tokens: 4096,
  messages: [
    { role: "system", content: "You are an agent." },
    { role: "user", content: "Refund order 42." },
    { role: "tool", name: "get_order", content: "x".repeat(40_000) },
    { role: "tool", name: "get_user", content: "short" },
  ],
  tools: [{ name: "get_order" }, { name: "get_user" }, { name: "unused_tool" }],
};

describe("applyRecipe", () => {
  it("swaps the model without mutating the input", () => {
    const result = applyRecipe(base, {
      type: "swap_model",
      spanName: "plan",
      from: "gpt-4o",
      to: "gpt-4o-mini",
    });
    expect(result.request.model).toBe("gpt-4o-mini");
    expect(base.model).toBe("gpt-4o");
    expect(result.changed).toContain("model");
  });

  it("caps output tokens to the smaller of current and recipe limit", () => {
    expect(
      applyRecipe(base, { type: "cap_output_tokens", spanName: "plan", maxTokens: 512 }).request
        .max_tokens,
    ).toBe(512);
    expect(
      applyRecipe(
        { ...base, max_tokens: 256 },
        {
          type: "cap_output_tokens",
          spanName: "plan",
          maxTokens: 512,
        },
      ).request.max_tokens,
    ).toBe(256);
  });

  it("trims only the named tool result", () => {
    const result = applyRecipe(base, {
      type: "trim_tool_result",
      toolName: "get_order",
      maxTokens: 100,
    });
    const toolMessages = result.request.messages.filter((message) => message.role === "tool");
    expect(toolMessages[0]?.content.length).toBeLessThan(1_000);
    expect(toolMessages[0]?.content.endsWith("…[trimmed]")).toBe(true);
    expect(toolMessages[1]?.content).toBe("short");
  });

  it("prunes unused tool definitions", () => {
    const result = applyRecipe(base, {
      type: "prune_tool_defs",
      spanName: "plan",
      removeTools: ["unused_tool"],
    });
    expect(result.request.tools?.map((tool) => tool.name)).toEqual(["get_order", "get_user"]);
  });

  it("adds Anthropic cache breakpoints to the prefix only", () => {
    const result = applyRecipe(base, {
      type: "enable_prompt_cache",
      provider: "anthropic",
      prefixMessages: 2,
    });
    expect(Array.isArray(result.request.messages[0]?.content)).toBe(true);
    expect(Array.isArray(result.request.messages[2]?.content)).toBe(false);
  });

  it("leaves OpenAI caching to the provider", () => {
    const result = applyRecipe(base, {
      type: "enable_prompt_cache",
      provider: "openai",
      prefixMessages: 2,
    });
    expect(typeof result.request.messages[0]?.content).toBe("string");
    expect(result.changed).not.toContain("messages");
  });

  it("summarizes history and keeps the last messages", () => {
    const result = applyRecipe(base, {
      type: "summarize_history",
      agentName: "agent",
      afterStep: 3,
      keepLast: 2,
    });
    expect(result.request.messages).toHaveLength(4);
    expect(result.request.messages[1]?.content).toContain("summarized");
  });

  it("records dedupe, step cap and retry policy metadata", () => {
    expect(
      applyRecipe(base, { type: "dedupe_tool_call", toolName: "get_order", cacheTtlSec: 60 })
        .request.toolCache,
    ).toEqual({ name: "get_order", ttlSec: 60 });
    expect(
      applyRecipe(base, { type: "cap_steps", agentName: "agent", maxSteps: 8 }).request.agent,
    ).toEqual({ maxSteps: 8 });
    expect(
      applyRecipe(base, {
        type: "retry_policy",
        target: "tool",
        maxRetries: 2,
        backoff: "exponential",
      }).request.retry,
    ).toEqual({ maxRetries: 2, backoff: "exponential" });
  });
});
