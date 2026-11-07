export const id = "D2_REDUNDANT_TOOL_CALL";
export const version = "1.0.0";
export const defaultConfig = {
    mutatingTools: [],
    minWasteCostUsd: 0.001,
};
export function detect(trace, config = defaultConfig) {
    const hits = [];
    // Group tool spans by (name, toolArgsHash)
    const toolGroups = new Map();
    for (const span of trace.spans) {
        if (span.kind !== "tool")
            continue;
        if (config.mutatingTools.includes(span.name))
            continue;
        const key = `${span.name}|${span.toolArgsHash || ""}`;
        if (!toolGroups.has(key)) {
            toolGroups.set(key, []);
        }
        toolGroups.get(key)?.push(span);
    }
    // Find redundant calls
    for (const [key, group] of toolGroups) {
        if (group.length <= 1)
            continue;
        // Check if results are identical
        const baseHash = group[0].outputHash;
        const allIdentical = group.every((s) => s.outputHash === baseHash);
        if (allIdentical && baseHash) {
            // Calculate waste
            let wastedCost = 0;
            const duplicates = group.slice(1);
            for (const dup of duplicates) {
                wastedCost += dup.costUsd || 0;
                // Add cost of downstream LLM tokens re-ingesting the result
                const nextLlmSpan = trace.spans.find((s) => s.kind === "llm" && s.startTime > dup.endTime && s.parentSpanId === dup.parentSpanId);
                if (nextLlmSpan && dup.resultTokens) {
                    // Estimate downstream cost: result tokens × input price of next span
                    const estimatedDownstreamCost = (dup.resultTokens / 1_000_000) * 0.001;
                    wastedCost += estimatedDownstreamCost;
                }
            }
            if (wastedCost >= config.minWasteCostUsd) {
                const [toolName] = key.split("|");
                hits.push({
                    detectorId: id,
                    fingerprint: `${id}|${toolName}`,
                    severity: wastedCost > 0.05 ? "medium" : "low",
                    wastedCostUsd: wastedCost,
                    wastedTokens: duplicates.reduce((sum, s) => sum + (s.resultTokens || 0), 0),
                    evidenceSpanIds: group.map((s) => s.spanId),
                    details: {
                        duplicateCount: duplicates.length,
                        toolName,
                    },
                    fixRecipe: {
                        type: "dedupe_tool_call",
                        toolName,
                        cacheTtlSec: 300,
                    },
                });
            }
        }
    }
    return hits;
}
//# sourceMappingURL=d2-redundant.js.map