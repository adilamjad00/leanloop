import { z } from "zod";

export const replayBaselineLimit = 256;
export const replayCandidateLimit = z
  .number()
  .int()
  .min(16)
  .max(replayBaselineLimit - 1);
export const replayComparisonSchema = z.enum(["text", "json"]);

export const replayRecipeSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("swap_model"),
    from: z.literal("gpt-4o"),
    to: z.literal("gpt-4o-mini"),
  }),
  z.object({
    type: z.literal("cap_output_tokens"),
    model: z.literal("gpt-4o"),
    maxTokens: replayCandidateLimit,
  }),
]);
