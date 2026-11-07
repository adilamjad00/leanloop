import { createHash } from "node:crypto";
export function stableStringify(obj) {
    return JSON.stringify(obj, (_key, value) => {
        if (typeof value === "object" && value !== null && !Array.isArray(value)) {
            const sorted = {};
            const keys = Object.keys(value).sort();
            for (const key of keys) {
                sorted[key] = value[key];
            }
            return sorted;
        }
        return value;
    });
}
export function sha256(data) {
    return createHash("sha256").update(data).digest("hex");
}
export function hashJson(obj) {
    return sha256(stableStringify(obj));
}
export function normalizeMessage(msg) {
    if (typeof msg === "object" &&
        msg !== null &&
        "role" in msg &&
        "content" in msg &&
        typeof msg.role === "string" &&
        typeof msg.content === "string") {
        const { role, content } = msg;
        return {
            role: role.trim(),
            content: String(content).trim().replace(/\s+/g, " "),
        };
    }
    return null;
}
export function normalizeMessages(messages) {
    if (!Array.isArray(messages)) {
        return [];
    }
    return messages
        .map((msg) => normalizeMessage(msg))
        .filter((msg) => msg !== null);
}
export function dropVolatileFields(obj) {
    if (typeof obj !== "object" || obj === null) {
        return obj;
    }
    if (Array.isArray(obj)) {
        return obj.map((item) => dropVolatileFields(item));
    }
    const result = {};
    for (const [key, value] of Object.entries(obj)) {
        if (!["id", "timestamp", "createdAt", "updatedAt", "requestId"].includes(key)) {
            result[key] = dropVolatileFields(value);
        }
    }
    return result;
}
export function hashMessages(messages) {
    return messages.map((msg) => hashJson(msg));
}
//# sourceMappingURL=hash.js.map