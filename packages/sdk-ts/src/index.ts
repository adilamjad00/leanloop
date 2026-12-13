// SDK package index
// TypeScript SDK for LeanLoop
export const VERSION = "0.0.1";

export { LeanLoopClient, initLeanLoop, getLeanLoopClient } from "./client.js";
export type { LeanLoopClientConfig, SpanData } from "./client.js";

export { wrapOpenAI } from "./wrappers/openai.js";
