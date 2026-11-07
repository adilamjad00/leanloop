export const id = "D5_TRAJECTORY_BLOAT";
export const version = "1.0.0";
export const defaultConfig = {
    minLlmSteps: 6,
    minSlopeTokens: 1500,
    maxFinalInputTokens: 30000,
    summarizeAfterStep: 4,
    summaryTargetTokens: 2000,
    minWasteCostUsd: 0.01,
    inputPricePerMToken: 3,
};
export function detect(trace, config = defaultConfig) {
    const hits = [];
    // Get LLM spans grouped by parent
    const spansByParent = new Map();
    for (const span of trace.spans) {
        if (span.kind !== "llm")
            continue;
        const parent = span.parentSpanId;
        if (!spansByParent.has(parent)) {
            spansByParent.set(parent, []);
        }
        spansByParent.get(parent)?.push(span);
    }
    // Check each parent group for trajectory bloat
    for (const [, parentSpans] of spansByParent) {
        if (parentSpans.length < config.minLlmSteps)
            continue;
        // Fit linear regression: step index vs input tokens
        const points = parentSpans
            .map((s, i) => [i, s.inputTokens || 0])
            .filter(([, tokens]) => tokens > 0);
        if (points.length < config.minLlmSteps)
            continue;
        const slope = computeSlope(points);
        const finalInputTokens = points[points.length - 1]?.[1] || 0;
        if (slope >= config.minSlopeTokens && finalInputTokens > config.maxFinalInputTokens) {
            // Calculate waste
            const wastedTokens = estimateWastedTokens(points, config.summarizeAfterStep, config.summaryTargetTokens);
            const wastedCost = (wastedTokens / 1_000_000) * config.inputPricePerMToken;
            if (wastedCost >= config.minWasteCostUsd) {
                const agentName = parentSpans[0]?.name || "agent";
                hits.push({
                    detectorId: id,
                    fingerprint: `${id}|${agentName}`,
                    severity: slope > 2000 ? "high" : "medium",
                    wastedCostUsd: wastedCost,
                    wastedTokens,
                    evidenceSpanIds: parentSpans.map((s) => s.spanId),
                    details: {
                        stepCount: parentSpans.length,
                        slope,
                        finalInputTokens,
                    },
                    fixRecipe: {
                        type: "summarize_history",
                        agentName,
                        afterStep: config.summarizeAfterStep,
                        keepLast: config.summaryTargetTokens,
                    },
                });
            }
        }
    }
    return hits;
}
function computeSlope(points) {
    if (points.length < 2)
        return 0;
    const n = points.length;
    const sumX = points.reduce((s, [x]) => s + x, 0);
    const sumY = points.reduce((s, [, y]) => s + y, 0);
    const sumXY = points.reduce((s, [x, y]) => s + x * y, 0);
    const sumX2 = points.reduce((s, [x]) => s + x * x, 0);
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    return slope;
}
function estimateWastedTokens(points, summarizeAfter, targetTokens) {
    let wasted = 0;
    for (let i = summarizeAfter; i < points.length; i++) {
        const [, tokens] = points[i];
        const excess = tokens - targetTokens;
        if (excess > 0) {
            wasted += excess;
        }
    }
    return wasted;
}
//# sourceMappingURL=d5-trajectory.js.map