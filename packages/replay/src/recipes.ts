import type { FixRecipe } from "@leanloop/core";

export interface ReplayMessage {
  role: string;
  content: string;
  name?: string;
  tool_call_id?: string;
  [key: string]: unknown;
}

export interface ReplayTool {
  name: string;
  description?: string;
  parameters?: unknown;
  [key: string]: unknown;
}

export interface ReplayRequest {
  model: string;
  messages: ReplayMessage[];
  tools?: ReplayTool[];
  max_tokens?: number;
  temperature?: number;
  [key: string]: unknown;
}

export interface RecipeResult {
  request: ReplayRequest;
  notes: string[];
  /** Request fields that changed, used to explain the patch. */
  changed: string[];
}

const APPROX_CHARS_PER_TOKEN = 4;

function truncateToTokens(text: string, maxTokens: number): string {
  const limit = Math.max(1, maxTokens) * APPROX_CHARS_PER_TOKEN;
  if (text.length <= limit) return text;
  return `${text.slice(0, limit)}\n…[trimmed]`;
}

/**
 * Apply a fix recipe to a stored provider request. Pure: it never mutates the
 * input and never calls a provider, so the same request always produces the
 * same candidate request.
 */
export function applyRecipe(request: ReplayRequest, recipe: FixRecipe): RecipeResult {
  const next: ReplayRequest = {
    ...request,
    messages: request.messages.map((message) => ({ ...message })),
    ...(request.tools ? { tools: request.tools.map((tool) => ({ ...tool })) } : {}),
  };
  const notes: string[] = [];
  const changed: string[] = [];

  switch (recipe.type) {
    case "swap_model": {
      next.model = recipe.to;
      changed.push("model");
      notes.push(`Swapped model from ${recipe.from} to ${recipe.to}.`);
      break;
    }
    case "cap_output_tokens": {
      const limit = Math.max(1, Math.floor(recipe.maxTokens));
      const current = typeof next.max_tokens === "number" ? next.max_tokens : limit;
      next.max_tokens = Math.min(current, limit);
      changed.push("max_tokens");
      notes.push(`Capped output tokens at ${next.max_tokens}.`);
      break;
    }
    case "trim_tool_result": {
      let trimmed = 0;
      next.messages = next.messages.map((message) => {
        if (message.role !== "tool") return message;
        if (message.name && message.name !== recipe.toolName) return message;
        const content = truncateToTokens(message.content, recipe.maxTokens);
        if (content !== message.content) trimmed += 1;
        return { ...message, content };
      });
      if (trimmed > 0) {
        changed.push("messages");
        notes.push(
          `Trimmed ${trimmed} ${recipe.toolName} tool result(s) to ${recipe.maxTokens} tokens.`,
        );
      }
      break;
    }
    case "prune_tool_defs": {
      const remove = new Set(recipe.removeTools);
      const before = next.tools?.length ?? 0;
      next.tools = (next.tools ?? []).filter((tool) => !remove.has(tool.name));
      if (next.tools.length !== before) {
        changed.push("tools");
        notes.push(`Removed ${before - next.tools.length} unused tool definition(s).`);
      }
      break;
    }
    case "enable_prompt_cache": {
      const provider = recipe.provider.toLowerCase();
      if (provider.includes("anthropic")) {
        next.messages = next.messages.map((message, index) =>
          index < recipe.prefixMessages
            ? {
                ...message,
                content: [
                  {
                    type: "text",
                    text: message.content,
                    cache_control: { type: "ephemeral" },
                  },
                ] as unknown as string,
              }
            : message,
        );
        changed.push("messages");
        notes.push(`Added cache_control to the first ${recipe.prefixMessages} message(s).`);
      } else {
        notes.push("Prompt caching is enabled automatically by this provider.");
      }
      break;
    }
    case "dedupe_tool_call": {
      next.toolCache = { name: recipe.toolName, ttlSec: recipe.cacheTtlSec };
      changed.push("toolCache");
      notes.push(`Cached ${recipe.toolName} results for ${recipe.cacheTtlSec}s per run.`);
      break;
    }
    case "cap_steps": {
      next.agent = { ...(next.agent as Record<string, unknown>), maxSteps: recipe.maxSteps };
      changed.push("agent.maxSteps");
      notes.push(`Limited ${recipe.agentName} to ${recipe.maxSteps} steps.`);
      break;
    }
    case "summarize_history": {
      const keepLast = Math.max(0, Math.floor(recipe.keepLast));
      const head = next.messages.slice(0, 1);
      const tail = next.messages.slice(-keepLast);
      if (next.messages.length > head.length + tail.length) {
        next.messages = [
          ...head,
          {
            role: "system",
            content: `[Earlier conversation summarized after step ${recipe.afterStep} to save context.]`,
          },
          ...tail,
        ];
        changed.push("messages");
        notes.push(`Summarized history, keeping the last ${keepLast} message(s).`);
      }
      break;
    }
    case "retry_policy": {
      next.retry = { maxRetries: recipe.maxRetries, backoff: recipe.backoff };
      changed.push("retry");
      notes.push(`Capped retries at ${recipe.maxRetries} with ${recipe.backoff} backoff.`);
      break;
    }
  }

  return { request: next, notes, changed };
}
