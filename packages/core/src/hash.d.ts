export declare function stableStringify(obj: unknown): string;
export declare function sha256(data: string): string;
export declare function hashJson(obj: unknown): string;
export interface NormalizedMessageForHash {
    role: string;
    content: string;
}
export declare function normalizeMessage(msg: unknown): NormalizedMessageForHash | null;
export declare function normalizeMessages(messages: unknown[]): NormalizedMessageForHash[];
export declare function dropVolatileFields(obj: unknown): unknown;
export declare function hashMessages(messages: NormalizedMessageForHash[]): string[];
//# sourceMappingURL=hash.d.ts.map