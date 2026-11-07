export const id = "D1_LOOP";
export const version = "1.0.0";
export const defaultConfig = {
    minRepeats: 3,
    minWasteCostUsd: 0.001,
};
export function detect(trace, config = defaultConfig) {
    const hits = [];
    // Group LLM spans by parent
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
    // Check each parent group for loops
    for (const [, parentSpans] of spansByParent) {
        const loops = findLoops(parentSpans, config, trace.outcome);
        hits.push(...loops);
    }
    return hits;
}
function findLoops(spans, config, traceOutcome) {
    const hits = [];
    for (let i = 0; i < spans.length - config.minRepeats + 1; i++) {
        const sequence = spans.slice(i, i + config.minRepeats);
        // Check if all spans in sequence have identical inputHash and toolCallsRequested
        const baseHash = sequence[0].inputHash;
        const baseTools = JSON.stringify(sequence[0].toolCallsRequested || []);
        const baseResultHash = sequence[0].outputHash;
        let allMatch = true;
        for (let j = 1; j < sequence.length; j++) {
            if (sequence[j].inputHash !== baseHash ||
                JSON.stringify(sequence[j].toolCallsRequested || []) !== baseTools ||
                sequence[j].outputHash !== baseResultHash) {
                allMatch = false;
                break;
            }
        }
        if (allMatch && baseHash) {
            // Calculate waste: cost of repeats beyond first two
            const repeats = sequence.length - 2;
            let wastedCost = 0;
            let wastedTokens = 0;
            for (let j = 2; j < sequence.length; j++) {
                wastedCost += sequence[j].costUsd || 0;
                wastedTokens += (sequence[j].inputTokens || 0) + (sequence[j].outputTokens || 0);
            }
            if (wastedCost >= config.minWasteCostUsd) {
                const toolNames = (sequence[0].toolCallsRequested || []).map((t) => t.name).join(",");
                const severity = wastedCost > 0.1 || traceOutcome === "failure" ? "high" : "medium";
                hits.push({
                    detectorId: id,
                    fingerprint: `${id}|${sequence[0].name}|${toolNames}`,
                    severity,
                    wastedCostUsd: wastedCost,
                    wastedTokens,
                    evidenceSpanIds: sequence.map((s) => s.spanId),
                    details: {
                        repeats,
                        sequenceLength: sequence.length,
                    },
                    fixRecipe: {
                        type: "cap_steps",
                        agentName: sequence[0].name,
                        maxSteps: i + 2,
                    },
                });
            }
        }
    }
    return hits;
}
//# sourceMappingURL=d1-loop.js.map