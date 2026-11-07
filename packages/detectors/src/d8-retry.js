export const id = "D8_RETRY_STORM";
export const version = "1.0.0";
export const defaultConfig = {
    minRetries: 3,
    minBackoffMs: 200,
    minWasteCostUsd: 0.001,
};
export function detect(trace, config = defaultConfig) {
    const hits = [];
    // Find error sequences
    let i = 0;
    while (i < trace.spans.length) {
        const span = trace.spans[i];
        if (span.status === "error" && (span.kind === "llm" || span.kind === "tool")) {
            const baseHash = span.inputHash || `${span.kind}:${span.name}`;
            const sequence = [span];
            let j = i + 1;
            // Look ahead for retries with same input
            while (j < trace.spans.length && sequence.length < 10) {
                const nextSpan = trace.spans[j];
                const nextHash = nextSpan.inputHash || `${nextSpan.kind}:${nextSpan.name}`;
                // Check if retry: same kind and name, same or similar hash
                if (nextSpan.kind === span.kind && nextSpan.name === span.name && nextHash === baseHash) {
                    const timeSinceLastError = nextSpan.startTime - (sequence[sequence.length - 1]?.endTime || 0);
                    if (nextSpan.status === "error") {
                        // Another error, accumulate
                        sequence.push(nextSpan);
                        j++;
                    }
                    else if (timeSinceLastError >= config.minBackoffMs) {
                        // Success after sufficient backoff - stop here
                        break;
                    }
                    else {
                        // Success too quickly after error, might still be a retry pattern
                        j++;
                    }
                }
                else if (nextSpan.status === "error") {
                    // Different error
                    break;
                }
                else {
                    j++;
                }
            }
            // Check if we found a retry storm
            if (sequence.length >= config.minRetries) {
                let wastedCost = 0;
                for (const retrySpan of sequence) {
                    wastedCost += retrySpan.costUsd || 0;
                }
                if (wastedCost >= config.minWasteCostUsd) {
                    hits.push({
                        detectorId: id,
                        fingerprint: `${id}|${span.name}`,
                        severity: sequence.length > 5 ? "high" : "medium",
                        wastedCostUsd: wastedCost,
                        wastedTokens: sequence.reduce((sum, s) => sum + (s.inputTokens || 0), 0),
                        evidenceSpanIds: sequence.map((s) => s.spanId),
                        details: {
                            target: span.name,
                            retryCount: sequence.length,
                            totalCost: wastedCost,
                        },
                        fixRecipe: {
                            type: "retry_policy",
                            target: span.name,
                            maxRetries: Math.max(1, Math.floor(sequence.length / 2)),
                            backoff: "exponential",
                        },
                    });
                }
            }
            i = Math.max(i + 1, j);
        }
        else {
            i++;
        }
    }
    return hits;
}
//# sourceMappingURL=d8-retry.js.map