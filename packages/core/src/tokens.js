let encoding = null;
function tryLoadTiktoken() {
    if (encoding !== null) {
        return;
    }
    try {
        const tiktokenModule = require("js-tiktoken");
        encoding = tiktokenModule.encoding_for_model("gpt-3.5-turbo");
    }
    catch {
        encoding = { encode: () => [] };
    }
}
export function approximateTokens(text) {
    if (typeof text !== "string") {
        return 0;
    }
    return Math.ceil(text.length / 4);
}
export function countTokensWithTiktoken(text, model) {
    if (!model?.includes("gpt")) {
        return approximateTokens(text);
    }
    tryLoadTiktoken();
    if (!encoding || encoding.encode.length === 0) {
        return approximateTokens(text);
    }
    try {
        const tokens = encoding.encode(text);
        return tokens.length;
    }
    catch {
        return approximateTokens(text);
    }
}
export function countTokens(text, model) {
    if (!text) {
        return 0;
    }
    if (model?.includes("gpt")) {
        return countTokensWithTiktoken(text, model);
    }
    return approximateTokens(text);
}
export function countToolDefTokens(toolDefs) {
    if (!Array.isArray(toolDefs)) {
        return 0;
    }
    let totalTokens = 0;
    for (const tool of toolDefs) {
        if (typeof tool === "object" && tool !== null) {
            const toolJson = JSON.stringify(tool);
            totalTokens += approximateTokens(toolJson);
        }
    }
    return totalTokens;
}
//# sourceMappingURL=tokens.js.map