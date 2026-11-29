import { z } from "zod";
declare const usageSchema: z.ZodObject<{
    inputTokens: z.ZodNumber;
    outputTokens: z.ZodNumber;
    cacheReadTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    cacheWriteTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    reasoningTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
}, "strip", z.ZodTypeAny, {
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens: number;
    cacheWriteTokens: number;
    reasoningTokens: number;
}, {
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens?: number | undefined;
    cacheWriteTokens?: number | undefined;
    reasoningTokens?: number | undefined;
}>;
export type Usage = z.infer<typeof usageSchema>;
declare const requestSchema: z.ZodObject<{
    messages: z.ZodOptional<z.ZodArray<z.ZodObject<{
        role: z.ZodString;
        content: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        role: string;
        content: string;
    }, {
        role: string;
        content: string;
    }>, "many">>;
    messageHashes: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    tools: z.ZodOptional<z.ZodArray<z.ZodUnknown, "many">>;
    params: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    params?: Record<string, unknown> | undefined;
    messages?: {
        role: string;
        content: string;
    }[] | undefined;
    messageHashes?: string[] | undefined;
    tools?: unknown[] | undefined;
}, {
    params?: Record<string, unknown> | undefined;
    messages?: {
        role: string;
        content: string;
    }[] | undefined;
    messageHashes?: string[] | undefined;
    tools?: unknown[] | undefined;
}>;
export type Request = z.infer<typeof requestSchema>;
declare const responseSchema: z.ZodObject<{
    content: z.ZodOptional<z.ZodString>;
    outputHash: z.ZodOptional<z.ZodString>;
    toolCalls: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        arguments: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        arguments?: Record<string, unknown> | undefined;
    }, {
        name: string;
        arguments?: Record<string, unknown> | undefined;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    content?: string | undefined;
    outputHash?: string | undefined;
    toolCalls?: {
        name: string;
        arguments?: Record<string, unknown> | undefined;
    }[] | undefined;
}, {
    content?: string | undefined;
    outputHash?: string | undefined;
    toolCalls?: {
        name: string;
        arguments?: Record<string, unknown> | undefined;
    }[] | undefined;
}>;
export type Response = z.infer<typeof responseSchema>;
declare const spanSchema: z.ZodDiscriminatedUnion<"kind", [z.ZodObject<{
    traceId: z.ZodString;
    spanId: z.ZodString;
    parentSpanId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    kind: z.ZodLiteral<"llm">;
    name: z.ZodString;
    startTime: z.ZodString;
    endTime: z.ZodString;
    status: z.ZodEnum<["ok", "error"]>;
    provider: z.ZodOptional<z.ZodString>;
    model: z.ZodOptional<z.ZodString>;
    usage: z.ZodOptional<z.ZodObject<{
        inputTokens: z.ZodNumber;
        outputTokens: z.ZodNumber;
        cacheReadTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
        cacheWriteTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
        reasoningTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    }, "strip", z.ZodTypeAny, {
        inputTokens: number;
        outputTokens: number;
        cacheReadTokens: number;
        cacheWriteTokens: number;
        reasoningTokens: number;
    }, {
        inputTokens: number;
        outputTokens: number;
        cacheReadTokens?: number | undefined;
        cacheWriteTokens?: number | undefined;
        reasoningTokens?: number | undefined;
    }>>;
    costUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    inputHash: z.ZodOptional<z.ZodString>;
    outputHash: z.ZodOptional<z.ZodString>;
    request: z.ZodOptional<z.ZodObject<{
        messages: z.ZodOptional<z.ZodArray<z.ZodObject<{
            role: z.ZodString;
            content: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            role: string;
            content: string;
        }, {
            role: string;
            content: string;
        }>, "many">>;
        messageHashes: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        tools: z.ZodOptional<z.ZodArray<z.ZodUnknown, "many">>;
        params: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, "strip", z.ZodTypeAny, {
        params?: Record<string, unknown> | undefined;
        messages?: {
            role: string;
            content: string;
        }[] | undefined;
        messageHashes?: string[] | undefined;
        tools?: unknown[] | undefined;
    }, {
        params?: Record<string, unknown> | undefined;
        messages?: {
            role: string;
            content: string;
        }[] | undefined;
        messageHashes?: string[] | undefined;
        tools?: unknown[] | undefined;
    }>>;
    response: z.ZodOptional<z.ZodObject<{
        content: z.ZodOptional<z.ZodString>;
        outputHash: z.ZodOptional<z.ZodString>;
        toolCalls: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            arguments: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            arguments?: Record<string, unknown> | undefined;
        }, {
            name: string;
            arguments?: Record<string, unknown> | undefined;
        }>, "many">>;
    }, "strip", z.ZodTypeAny, {
        content?: string | undefined;
        outputHash?: string | undefined;
        toolCalls?: {
            name: string;
            arguments?: Record<string, unknown> | undefined;
        }[] | undefined;
    }, {
        content?: string | undefined;
        outputHash?: string | undefined;
        toolCalls?: {
            name: string;
            arguments?: Record<string, unknown> | undefined;
        }[] | undefined;
    }>>;
    toolDefsHash: z.ZodOptional<z.ZodString>;
    toolDefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        tokens: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        tokens?: number | undefined;
    }, {
        name: string;
        tokens?: number | undefined;
    }>, "many">>;
    messageHashes: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    attributes: z.ZodDefault<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
}, "strip", z.ZodTypeAny, {
    status: "ok" | "error";
    name: string;
    traceId: string;
    spanId: string;
    kind: "llm";
    startTime: string;
    endTime: string;
    attributes: Record<string, unknown>;
    messageHashes?: string[] | undefined;
    outputHash?: string | undefined;
    parentSpanId?: string | null | undefined;
    provider?: string | undefined;
    model?: string | undefined;
    usage?: {
        inputTokens: number;
        outputTokens: number;
        cacheReadTokens: number;
        cacheWriteTokens: number;
        reasoningTokens: number;
    } | undefined;
    costUsd?: number | null | undefined;
    inputHash?: string | undefined;
    request?: {
        params?: Record<string, unknown> | undefined;
        messages?: {
            role: string;
            content: string;
        }[] | undefined;
        messageHashes?: string[] | undefined;
        tools?: unknown[] | undefined;
    } | undefined;
    response?: {
        content?: string | undefined;
        outputHash?: string | undefined;
        toolCalls?: {
            name: string;
            arguments?: Record<string, unknown> | undefined;
        }[] | undefined;
    } | undefined;
    toolDefsHash?: string | undefined;
    toolDefs?: {
        name: string;
        tokens?: number | undefined;
    }[] | undefined;
}, {
    status: "ok" | "error";
    name: string;
    traceId: string;
    spanId: string;
    kind: "llm";
    startTime: string;
    endTime: string;
    messageHashes?: string[] | undefined;
    outputHash?: string | undefined;
    parentSpanId?: string | null | undefined;
    provider?: string | undefined;
    model?: string | undefined;
    usage?: {
        inputTokens: number;
        outputTokens: number;
        cacheReadTokens?: number | undefined;
        cacheWriteTokens?: number | undefined;
        reasoningTokens?: number | undefined;
    } | undefined;
    costUsd?: number | null | undefined;
    inputHash?: string | undefined;
    request?: {
        params?: Record<string, unknown> | undefined;
        messages?: {
            role: string;
            content: string;
        }[] | undefined;
        messageHashes?: string[] | undefined;
        tools?: unknown[] | undefined;
    } | undefined;
    response?: {
        content?: string | undefined;
        outputHash?: string | undefined;
        toolCalls?: {
            name: string;
            arguments?: Record<string, unknown> | undefined;
        }[] | undefined;
    } | undefined;
    toolDefsHash?: string | undefined;
    toolDefs?: {
        name: string;
        tokens?: number | undefined;
    }[] | undefined;
    attributes?: Record<string, unknown> | undefined;
}>, z.ZodObject<{
    traceId: z.ZodString;
    spanId: z.ZodString;
    parentSpanId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    kind: z.ZodLiteral<"tool">;
    name: z.ZodString;
    startTime: z.ZodString;
    endTime: z.ZodString;
    status: z.ZodEnum<["ok", "error"]>;
    costUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    toolArgsHash: z.ZodOptional<z.ZodString>;
    outputHash: z.ZodOptional<z.ZodString>;
    resultTokens: z.ZodOptional<z.ZodNumber>;
    attributes: z.ZodDefault<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
}, "strip", z.ZodTypeAny, {
    status: "ok" | "error";
    name: string;
    traceId: string;
    spanId: string;
    kind: "tool";
    startTime: string;
    endTime: string;
    attributes: Record<string, unknown>;
    outputHash?: string | undefined;
    parentSpanId?: string | null | undefined;
    costUsd?: number | null | undefined;
    toolArgsHash?: string | undefined;
    resultTokens?: number | undefined;
}, {
    status: "ok" | "error";
    name: string;
    traceId: string;
    spanId: string;
    kind: "tool";
    startTime: string;
    endTime: string;
    outputHash?: string | undefined;
    parentSpanId?: string | null | undefined;
    costUsd?: number | null | undefined;
    attributes?: Record<string, unknown> | undefined;
    toolArgsHash?: string | undefined;
    resultTokens?: number | undefined;
}>, z.ZodObject<{
    traceId: z.ZodString;
    spanId: z.ZodString;
    parentSpanId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    kind: z.ZodEnum<["retrieval", "agent", "chain", "embedding", "custom"]>;
    name: z.ZodString;
    startTime: z.ZodString;
    endTime: z.ZodString;
    status: z.ZodEnum<["ok", "error"]>;
    costUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    resultTokens: z.ZodOptional<z.ZodNumber>;
    outputHash: z.ZodOptional<z.ZodString>;
    attributes: z.ZodDefault<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
}, "strip", z.ZodTypeAny, {
    status: "ok" | "error";
    name: string;
    traceId: string;
    spanId: string;
    kind: "custom" | "retrieval" | "agent" | "chain" | "embedding";
    startTime: string;
    endTime: string;
    attributes: Record<string, unknown>;
    outputHash?: string | undefined;
    parentSpanId?: string | null | undefined;
    costUsd?: number | null | undefined;
    resultTokens?: number | undefined;
}, {
    status: "ok" | "error";
    name: string;
    traceId: string;
    spanId: string;
    kind: "custom" | "retrieval" | "agent" | "chain" | "embedding";
    startTime: string;
    endTime: string;
    outputHash?: string | undefined;
    parentSpanId?: string | null | undefined;
    costUsd?: number | null | undefined;
    attributes?: Record<string, unknown> | undefined;
    resultTokens?: number | undefined;
}>]>;
export type Span = z.infer<typeof spanSchema>;
declare const sdkInfoSchema: z.ZodObject<{
    name: z.ZodString;
    version: z.ZodString;
}, "strip", z.ZodTypeAny, {
    name: string;
    version: string;
}, {
    name: string;
    version: string;
}>;
export type SdkInfo = z.infer<typeof sdkInfoSchema>;
export declare const ingestBatchSchema: z.ZodObject<{
    sdk: z.ZodObject<{
        name: z.ZodString;
        version: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        name: string;
        version: string;
    }, {
        name: string;
        version: string;
    }>;
    environment: z.ZodDefault<z.ZodString>;
    release: z.ZodOptional<z.ZodString>;
    spans: z.ZodArray<z.ZodDiscriminatedUnion<"kind", [z.ZodObject<{
        traceId: z.ZodString;
        spanId: z.ZodString;
        parentSpanId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        kind: z.ZodLiteral<"llm">;
        name: z.ZodString;
        startTime: z.ZodString;
        endTime: z.ZodString;
        status: z.ZodEnum<["ok", "error"]>;
        provider: z.ZodOptional<z.ZodString>;
        model: z.ZodOptional<z.ZodString>;
        usage: z.ZodOptional<z.ZodObject<{
            inputTokens: z.ZodNumber;
            outputTokens: z.ZodNumber;
            cacheReadTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
            cacheWriteTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
            reasoningTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
        }, "strip", z.ZodTypeAny, {
            inputTokens: number;
            outputTokens: number;
            cacheReadTokens: number;
            cacheWriteTokens: number;
            reasoningTokens: number;
        }, {
            inputTokens: number;
            outputTokens: number;
            cacheReadTokens?: number | undefined;
            cacheWriteTokens?: number | undefined;
            reasoningTokens?: number | undefined;
        }>>;
        costUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        inputHash: z.ZodOptional<z.ZodString>;
        outputHash: z.ZodOptional<z.ZodString>;
        request: z.ZodOptional<z.ZodObject<{
            messages: z.ZodOptional<z.ZodArray<z.ZodObject<{
                role: z.ZodString;
                content: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                role: string;
                content: string;
            }, {
                role: string;
                content: string;
            }>, "many">>;
            messageHashes: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            tools: z.ZodOptional<z.ZodArray<z.ZodUnknown, "many">>;
            params: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, "strip", z.ZodTypeAny, {
            params?: Record<string, unknown> | undefined;
            messages?: {
                role: string;
                content: string;
            }[] | undefined;
            messageHashes?: string[] | undefined;
            tools?: unknown[] | undefined;
        }, {
            params?: Record<string, unknown> | undefined;
            messages?: {
                role: string;
                content: string;
            }[] | undefined;
            messageHashes?: string[] | undefined;
            tools?: unknown[] | undefined;
        }>>;
        response: z.ZodOptional<z.ZodObject<{
            content: z.ZodOptional<z.ZodString>;
            outputHash: z.ZodOptional<z.ZodString>;
            toolCalls: z.ZodOptional<z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                arguments: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, "strip", z.ZodTypeAny, {
                name: string;
                arguments?: Record<string, unknown> | undefined;
            }, {
                name: string;
                arguments?: Record<string, unknown> | undefined;
            }>, "many">>;
        }, "strip", z.ZodTypeAny, {
            content?: string | undefined;
            outputHash?: string | undefined;
            toolCalls?: {
                name: string;
                arguments?: Record<string, unknown> | undefined;
            }[] | undefined;
        }, {
            content?: string | undefined;
            outputHash?: string | undefined;
            toolCalls?: {
                name: string;
                arguments?: Record<string, unknown> | undefined;
            }[] | undefined;
        }>>;
        toolDefsHash: z.ZodOptional<z.ZodString>;
        toolDefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            tokens: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            tokens?: number | undefined;
        }, {
            name: string;
            tokens?: number | undefined;
        }>, "many">>;
        messageHashes: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        attributes: z.ZodDefault<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
    }, "strip", z.ZodTypeAny, {
        status: "ok" | "error";
        name: string;
        traceId: string;
        spanId: string;
        kind: "llm";
        startTime: string;
        endTime: string;
        attributes: Record<string, unknown>;
        messageHashes?: string[] | undefined;
        outputHash?: string | undefined;
        parentSpanId?: string | null | undefined;
        provider?: string | undefined;
        model?: string | undefined;
        usage?: {
            inputTokens: number;
            outputTokens: number;
            cacheReadTokens: number;
            cacheWriteTokens: number;
            reasoningTokens: number;
        } | undefined;
        costUsd?: number | null | undefined;
        inputHash?: string | undefined;
        request?: {
            params?: Record<string, unknown> | undefined;
            messages?: {
                role: string;
                content: string;
            }[] | undefined;
            messageHashes?: string[] | undefined;
            tools?: unknown[] | undefined;
        } | undefined;
        response?: {
            content?: string | undefined;
            outputHash?: string | undefined;
            toolCalls?: {
                name: string;
                arguments?: Record<string, unknown> | undefined;
            }[] | undefined;
        } | undefined;
        toolDefsHash?: string | undefined;
        toolDefs?: {
            name: string;
            tokens?: number | undefined;
        }[] | undefined;
    }, {
        status: "ok" | "error";
        name: string;
        traceId: string;
        spanId: string;
        kind: "llm";
        startTime: string;
        endTime: string;
        messageHashes?: string[] | undefined;
        outputHash?: string | undefined;
        parentSpanId?: string | null | undefined;
        provider?: string | undefined;
        model?: string | undefined;
        usage?: {
            inputTokens: number;
            outputTokens: number;
            cacheReadTokens?: number | undefined;
            cacheWriteTokens?: number | undefined;
            reasoningTokens?: number | undefined;
        } | undefined;
        costUsd?: number | null | undefined;
        inputHash?: string | undefined;
        request?: {
            params?: Record<string, unknown> | undefined;
            messages?: {
                role: string;
                content: string;
            }[] | undefined;
            messageHashes?: string[] | undefined;
            tools?: unknown[] | undefined;
        } | undefined;
        response?: {
            content?: string | undefined;
            outputHash?: string | undefined;
            toolCalls?: {
                name: string;
                arguments?: Record<string, unknown> | undefined;
            }[] | undefined;
        } | undefined;
        toolDefsHash?: string | undefined;
        toolDefs?: {
            name: string;
            tokens?: number | undefined;
        }[] | undefined;
        attributes?: Record<string, unknown> | undefined;
    }>, z.ZodObject<{
        traceId: z.ZodString;
        spanId: z.ZodString;
        parentSpanId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        kind: z.ZodLiteral<"tool">;
        name: z.ZodString;
        startTime: z.ZodString;
        endTime: z.ZodString;
        status: z.ZodEnum<["ok", "error"]>;
        costUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        toolArgsHash: z.ZodOptional<z.ZodString>;
        outputHash: z.ZodOptional<z.ZodString>;
        resultTokens: z.ZodOptional<z.ZodNumber>;
        attributes: z.ZodDefault<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
    }, "strip", z.ZodTypeAny, {
        status: "ok" | "error";
        name: string;
        traceId: string;
        spanId: string;
        kind: "tool";
        startTime: string;
        endTime: string;
        attributes: Record<string, unknown>;
        outputHash?: string | undefined;
        parentSpanId?: string | null | undefined;
        costUsd?: number | null | undefined;
        toolArgsHash?: string | undefined;
        resultTokens?: number | undefined;
    }, {
        status: "ok" | "error";
        name: string;
        traceId: string;
        spanId: string;
        kind: "tool";
        startTime: string;
        endTime: string;
        outputHash?: string | undefined;
        parentSpanId?: string | null | undefined;
        costUsd?: number | null | undefined;
        attributes?: Record<string, unknown> | undefined;
        toolArgsHash?: string | undefined;
        resultTokens?: number | undefined;
    }>, z.ZodObject<{
        traceId: z.ZodString;
        spanId: z.ZodString;
        parentSpanId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        kind: z.ZodEnum<["retrieval", "agent", "chain", "embedding", "custom"]>;
        name: z.ZodString;
        startTime: z.ZodString;
        endTime: z.ZodString;
        status: z.ZodEnum<["ok", "error"]>;
        costUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        resultTokens: z.ZodOptional<z.ZodNumber>;
        outputHash: z.ZodOptional<z.ZodString>;
        attributes: z.ZodDefault<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
    }, "strip", z.ZodTypeAny, {
        status: "ok" | "error";
        name: string;
        traceId: string;
        spanId: string;
        kind: "custom" | "retrieval" | "agent" | "chain" | "embedding";
        startTime: string;
        endTime: string;
        attributes: Record<string, unknown>;
        outputHash?: string | undefined;
        parentSpanId?: string | null | undefined;
        costUsd?: number | null | undefined;
        resultTokens?: number | undefined;
    }, {
        status: "ok" | "error";
        name: string;
        traceId: string;
        spanId: string;
        kind: "custom" | "retrieval" | "agent" | "chain" | "embedding";
        startTime: string;
        endTime: string;
        outputHash?: string | undefined;
        parentSpanId?: string | null | undefined;
        costUsd?: number | null | undefined;
        attributes?: Record<string, unknown> | undefined;
        resultTokens?: number | undefined;
    }>]>, "many">;
}, "strip", z.ZodTypeAny, {
    sdk: {
        name: string;
        version: string;
    };
    environment: string;
    spans: ({
        status: "ok" | "error";
        name: string;
        traceId: string;
        spanId: string;
        kind: "llm";
        startTime: string;
        endTime: string;
        attributes: Record<string, unknown>;
        messageHashes?: string[] | undefined;
        outputHash?: string | undefined;
        parentSpanId?: string | null | undefined;
        provider?: string | undefined;
        model?: string | undefined;
        usage?: {
            inputTokens: number;
            outputTokens: number;
            cacheReadTokens: number;
            cacheWriteTokens: number;
            reasoningTokens: number;
        } | undefined;
        costUsd?: number | null | undefined;
        inputHash?: string | undefined;
        request?: {
            params?: Record<string, unknown> | undefined;
            messages?: {
                role: string;
                content: string;
            }[] | undefined;
            messageHashes?: string[] | undefined;
            tools?: unknown[] | undefined;
        } | undefined;
        response?: {
            content?: string | undefined;
            outputHash?: string | undefined;
            toolCalls?: {
                name: string;
                arguments?: Record<string, unknown> | undefined;
            }[] | undefined;
        } | undefined;
        toolDefsHash?: string | undefined;
        toolDefs?: {
            name: string;
            tokens?: number | undefined;
        }[] | undefined;
    } | {
        status: "ok" | "error";
        name: string;
        traceId: string;
        spanId: string;
        kind: "tool";
        startTime: string;
        endTime: string;
        attributes: Record<string, unknown>;
        outputHash?: string | undefined;
        parentSpanId?: string | null | undefined;
        costUsd?: number | null | undefined;
        toolArgsHash?: string | undefined;
        resultTokens?: number | undefined;
    } | {
        status: "ok" | "error";
        name: string;
        traceId: string;
        spanId: string;
        kind: "custom" | "retrieval" | "agent" | "chain" | "embedding";
        startTime: string;
        endTime: string;
        attributes: Record<string, unknown>;
        outputHash?: string | undefined;
        parentSpanId?: string | null | undefined;
        costUsd?: number | null | undefined;
        resultTokens?: number | undefined;
    })[];
    release?: string | undefined;
}, {
    sdk: {
        name: string;
        version: string;
    };
    spans: ({
        status: "ok" | "error";
        name: string;
        traceId: string;
        spanId: string;
        kind: "llm";
        startTime: string;
        endTime: string;
        messageHashes?: string[] | undefined;
        outputHash?: string | undefined;
        parentSpanId?: string | null | undefined;
        provider?: string | undefined;
        model?: string | undefined;
        usage?: {
            inputTokens: number;
            outputTokens: number;
            cacheReadTokens?: number | undefined;
            cacheWriteTokens?: number | undefined;
            reasoningTokens?: number | undefined;
        } | undefined;
        costUsd?: number | null | undefined;
        inputHash?: string | undefined;
        request?: {
            params?: Record<string, unknown> | undefined;
            messages?: {
                role: string;
                content: string;
            }[] | undefined;
            messageHashes?: string[] | undefined;
            tools?: unknown[] | undefined;
        } | undefined;
        response?: {
            content?: string | undefined;
            outputHash?: string | undefined;
            toolCalls?: {
                name: string;
                arguments?: Record<string, unknown> | undefined;
            }[] | undefined;
        } | undefined;
        toolDefsHash?: string | undefined;
        toolDefs?: {
            name: string;
            tokens?: number | undefined;
        }[] | undefined;
        attributes?: Record<string, unknown> | undefined;
    } | {
        status: "ok" | "error";
        name: string;
        traceId: string;
        spanId: string;
        kind: "tool";
        startTime: string;
        endTime: string;
        outputHash?: string | undefined;
        parentSpanId?: string | null | undefined;
        costUsd?: number | null | undefined;
        attributes?: Record<string, unknown> | undefined;
        toolArgsHash?: string | undefined;
        resultTokens?: number | undefined;
    } | {
        status: "ok" | "error";
        name: string;
        traceId: string;
        spanId: string;
        kind: "custom" | "retrieval" | "agent" | "chain" | "embedding";
        startTime: string;
        endTime: string;
        outputHash?: string | undefined;
        parentSpanId?: string | null | undefined;
        costUsd?: number | null | undefined;
        attributes?: Record<string, unknown> | undefined;
        resultTokens?: number | undefined;
    })[];
    environment?: string | undefined;
    release?: string | undefined;
}>;
export type IngestBatch = z.infer<typeof ingestBatchSchema>;
export declare function validateIngestBatch(data: unknown): {
    batch: IngestBatch | null;
    errors: string[];
};
export {};
//# sourceMappingURL=ingest.d.ts.map