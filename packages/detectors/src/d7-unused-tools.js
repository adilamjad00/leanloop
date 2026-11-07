export const id = "D7_UNUSED_TOOL_DEFS";
export const version = "1.0.0";
export const defaultConfig = {
    minWasteCostUsd: 0.001,
    inputPricePerMToken: 3,
};
export function detect(trace, config = defaultConfig) {
    const hits = [];
    // Map spans by name
    const spansByName = new Map();
    for (const span of trace.spans) {
        if (span.kind !== "llm" || !span.toolDefs)
            continue;
        if (!spansByName.has(span.name)) {
            spansByName.set(span.name, []);
        }
        spansByName.get(span.name)?.push(span);
    }
    // For each span name, find tools never called
    for (const [spanName, spans] of spansByName) {
        if (spans.length === 0)
            continue;
        // Collect all defined tools and all called tools
        const definedTools = new Set();
        const calledTools = new Set();
        for (const span of spans) {
            if (span.toolDefs) {
                for (const t of span.toolDefs) {
                    definedTools.add(t.name);
                }
            }
            if (span.toolCallsRequested) {
                for (const t of span.toolCallsRequested) {
                    calledTools.add(t.name);
                }
            }
        }
        // Find unused tools
        const unusedTools = [];
        for (const toolDef of spans[0]?.toolDefs || []) {
            if (!calledTools.has(toolDef.name)) {
                unusedTools.push(toolDef);
            }
        }
        if (unusedTools.length === 0)
            continue;
        // Calculate waste: unused tool tokens times count of spans times input price
        const totalUnusedTokens = unusedTools.reduce((sum, t) => sum + t.tokens, 0);
        const wastedTokens = totalUnusedTokens * spans.length;
        const wastedCost = (wastedTokens / 1_000_000) * config.inputPricePerMToken;
        if (wastedCost >= config.minWasteCostUsd) {
            hits.push({
                detectorId: id,
                fingerprint: `${id}|${spanName}`,
                severity: totalUnusedTokens > 500 ? "medium" : "low",
                wastedCostUsd: wastedCost,
                wastedTokens,
                evidenceSpanIds: spans.map((s) => s.spanId),
                details: {
                    spanName,
                    unusedToolCount: unusedTools.length,
                    unusedTools: unusedTools.map((t) => t.name),
                },
                fixRecipe: {
                    type: "prune_tool_defs",
                    spanName,
                    removeTools: unusedTools.map((t) => t.name),
                },
            });
        }
    }
    return hits;
}
//# sourceMappingURL=d7-unused-tools.js.map