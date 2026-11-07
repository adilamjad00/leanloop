/**
 * Redaction patterns for SDK and server-side data sanitization.
 * Removes or masks sensitive information from payloads before storage.
 */
export interface RedactionRule {
    type: "regex" | "path";
    pattern?: string;
    replace?: string;
    path?: string;
}
export declare function redactText(text: string, rules?: RedactionRule[], replacement?: string): string;
export declare function redactObject(obj: unknown, rules?: RedactionRule[], replacement?: string): unknown;
export declare function getDefaultRedactionRules(): RedactionRule[];
//# sourceMappingURL=redaction.d.ts.map