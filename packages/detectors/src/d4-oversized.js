import { getAllModels } from "@leanloop/core";
export const id = "D4_OVERSIZED_MODEL";
export const version = "1.0.0";
export const defaultConfig = {
    maxOutputTokens: 150,
    maxInputTokens: 4000,
    maxToolArgs: 500,
    minWasteCostUsd: 0.005,
};
export function detect(trace, config = defaultConfig) {
    const hits = [];
    // Get model info
    const models = getAllModels();
    const modelsByName = new Map(models.map((m) => [m.id, m]));
    // Find premium-tier LLM spans that might be oversized
    for (const span of trace.spans) {
        if (span.kind !== "llm" || !span.model)
            continue;
        const modelInfo = modelsByName.get(span.model);
        if (!modelInfo || modelInfo.tier !== "premium")
            continue;
        // Check if this span is "simple"
        if ((span.outputTokens || 0) > config.maxOutputTokens ||
            (span.inputTokens || 0) > config.maxInputTokens) {
            continue;
        }
        // Check tool usage
        const toolCalls = span.toolCallsRequested || [];
        if (toolCalls.length > 1)
            continue;
        if (toolCalls.length === 1) {
            const toolArgsSize = span.toolArgsHash?.length || 0;
            if (toolArgsSize > config.maxToolArgs)
                continue;
        }
        // This is a simple step using a premium model
        // Find a cheaper alternative from the same provider
        const downgradeModel = modelInfo.downgradeTo
            ? models.find((m) => m.id === modelInfo.downgradeTo)
            : null;
        if (downgradeModel && span.costUsd !== null) {
            // Estimate cost with cheaper model
            const inputTokens = span.inputTokens || 0;
            const outputTokens = span.outputTokens || 0;
            const premiumCost = (inputTokens / 1_000_000) * modelInfo.input + (outputTokens / 1_000_000) * modelInfo.output;
            const cheaperCost = (inputTokens / 1_000_000) * downgradeModel.input +
                (outputTokens / 1_000_000) * downgradeModel.output;
            const savings = premiumCost - cheaperCost;
            if (savings >= config.minWasteCostUsd) {
                hits.push({
                    detectorId: id,
                    fingerprint: `${id}|${span.name}|${span.model}`,
                    severity: "low",
                    wastedCostUsd: savings,
                    wastedTokens: 0,
                    evidenceSpanIds: [span.spanId],
                    details: {
                        spanName: span.name,
                        currentModel: span.model,
                        suggestedModel: downgradeModel.id,
                        estimatedSavings: savings,
                    },
                    fixRecipe: {
                        type: "swap_model",
                        spanName: span.name,
                        from: span.model,
                        to: downgradeModel.id,
                    },
                });
            }
        }
    }
    return hits;
}
//# sourceMappingURL=d4-oversized.js.map