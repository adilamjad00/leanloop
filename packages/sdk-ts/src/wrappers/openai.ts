import { v4 as uuid } from "uuid";
import { type SpanData, getLeanLoopClient } from "../client.js";

// biome-ignore lint/suspicious/noExplicitAny: Dynamic OpenAI client interception
export function wrapOpenAI(openaiClient: any) {
  const originalCreate = openaiClient.chat.completions.create;

  // biome-ignore lint/suspicious/noExplicitAny: Dynamic method override for OpenAI client
  // biome-ignore lint/suspicious/noExplicitAny: this binding for OpenAI client context
  // biome-ignore lint/suspicious/noExplicitAny: OpenAI completion params
  openaiClient.chat.completions.create = async function (this: any, params: any) {
    const client = getLeanLoopClient();
    if (!client) {
      return originalCreate.call(this, params);
    }

    const spanId = uuid();
    const traceId = client.getTraceContext() || uuid();
    const startTime = new Date();

    try {
      // Call original method
      const result = await originalCreate.call(this, params);

      // Record successful span
      const span: SpanData = {
        traceId,
        spanId,
        kind: "llm",
        name: "chat.completions.create",
        startTime,
        endTime: new Date(),
        status: "ok",
        model: params.model,
        input: {
          messages: params.messages,
          model: params.model,
          temperature: params.temperature,
        },
        output: {
          content: result.choices?.[0]?.message?.content,
        },
        inputTokens: result.usage?.prompt_tokens,
        outputTokens: result.usage?.completion_tokens,
        cacheReadTokens: result.usage?.prompt_tokens_details?.cache_read_input_tokens,
        cacheWriteTokens: result.usage?.prompt_tokens_details?.cache_creation_input_tokens,
      };

      client.recordSpan(span);
      return result;
    } catch (error) {
      // Record error span
      const span: SpanData = {
        traceId,
        spanId,
        kind: "llm",
        name: "chat.completions.create",
        startTime,
        endTime: new Date(),
        status: "error",
        model: params.model,
        input: { messages: params.messages },
        error: {
          message: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined,
        },
      };

      client.recordSpan(span);
      throw error; // Re-throw to user code
    }
  };

  return openaiClient;
}
