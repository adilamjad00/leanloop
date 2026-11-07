/**
 * Redaction patterns for SDK and server-side data sanitization.
 * Removes or masks sensitive information from payloads before storage.
 */

export interface RedactionRule {
  type: "regex" | "path";
  pattern?: string; // regex pattern
  replace?: string; // replacement text (default: "***REDACTED***")
  path?: string; // JSONPath for nested fields
}

// Built-in patterns
const BUILTIN_PATTERNS: Record<string, RegExp> = {
  // Email addresses
  email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,

  // Phone numbers (US)
  phone: /\b(\d{3}[-.]?\d{3}[-.]?\d{4})\b/g,

  // Credit card numbers (simple)
  creditCard: /\b(\d{4}[\s-]?){3}\d{4}\b/g,

  // API keys (common prefixes)
  apiKey: /\b(sk_live|sk_test|pk_live|pk_test|rk_live|rk_test)_[A-Za-z0-9]{20,}\b/g,

  // JWTs
  jwt: /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g,

  // AWS keys
  awsKey: /\bAKIA[0-9A-Z]{16}\b/g,

  // Bearer tokens
  bearerToken: /Bearer\s+[A-Za-z0-9._\-~+/]+=*/gi,

  // Password fields (common patterns)
  passwordValue: /"password"\s*:\s*"[^"]*"/gi,
};

export function redactText(
  text: string,
  rules: RedactionRule[] = [],
  replacement: string = "***REDACTED***",
): string {
  let result = text;

  for (const rule of rules) {
    if (rule.type === "regex" && rule.pattern) {
      try {
        const regex = new RegExp(rule.pattern, "g");
        result = result.replace(regex, rule.replace || replacement);
      } catch (e) {
        console.warn(`Invalid regex pattern: ${rule.pattern}`, e);
      }
    }
  }

  // Apply builtin patterns
  for (const [, pattern] of Object.entries(BUILTIN_PATTERNS)) {
    result = result.replace(pattern, replacement);
  }

  return result;
}

export function redactObject(
  obj: unknown,
  rules: RedactionRule[] = [],
  replacement: string = "***REDACTED***",
): unknown {
  if (typeof obj === "string") {
    return redactText(obj, rules, replacement);
  }

  if (typeof obj !== "object" || obj === null) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => redactObject(item, rules, replacement));
  }

  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    // Check path-based rules
    let shouldRedact = false;
    for (const rule of rules) {
      if (rule.type === "path" && rule.path === key) {
        shouldRedact = true;
        break;
      }
    }

    if (shouldRedact) {
      result[key] = replacement;
    } else if (typeof value === "string") {
      result[key] = redactText(value, rules, replacement);
    } else if (typeof value === "object" && value !== null) {
      result[key] = redactObject(value, rules, replacement);
    } else {
      result[key] = value;
    }
  }

  return result;
}

export function getDefaultRedactionRules(): RedactionRule[] {
  return [
    { type: "regex", pattern: BUILTIN_PATTERNS.email!.source },
    { type: "regex", pattern: BUILTIN_PATTERNS.creditCard!.source },
    { type: "regex", pattern: BUILTIN_PATTERNS.apiKey!.source },
    { type: "regex", pattern: BUILTIN_PATTERNS.jwt!.source },
    { type: "path", path: "password" },
    { type: "path", path: "apiKey" },
    { type: "path", path: "secret" },
  ];
}
