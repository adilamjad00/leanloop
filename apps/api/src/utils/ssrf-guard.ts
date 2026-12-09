// SSRF (Server-Side Request Forgery) protection utility
// Prevents requests to internal IP ranges and sensitive URLs

const BLOCKED_HOSTS = [
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "169.254.169.254", // AWS metadata
  "[::1]", // IPv6 localhost
];

const BLOCKED_RANGES = [
  /^169\.254\./,
  /^100\.(?:6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\./,
  /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/, // 10.0.0.0/8
  /^172\.(1[6-9]|2[0-9]|3[01])\.\d{1,3}\.\d{1,3}$/, // 172.16.0.0/12
  /^192\.168\.\d{1,3}\.\d{1,3}$/, // 192.168.0.0/16
  /^(?:0|127)\.\d{1,3}\.\d{1,3}\.\d{1,3}$/, // 127.0.0.0/8
];

function isBlockedIp(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (host.startsWith("[")) {
    return /^\[(?:::\]|::1\]|::ffff:|f[cd]|fe[89ab]|ff)/.test(host);
  }

  // Check exact matches
  if (BLOCKED_HOSTS.includes(host)) {
    return true;
  }

  // Check IP ranges
  return BLOCKED_RANGES.some((pattern) => pattern.test(host));
}

export function validateUrl(urlString: string): { valid: boolean; reason?: string } {
  try {
    const url = new URL(urlString);

    if (!["http:", "https:"].includes(url.protocol)) {
      return { valid: false, reason: "Blocked protocol" };
    }

    // Check hostname
    if (isBlockedIp(url.hostname)) {
      return { valid: false, reason: "Internal IP address blocked" };
    }

    if (url.username || url.password)
      return { valid: false, reason: "URL credentials are blocked" };

    return { valid: true };
  } catch (_error) {
    return { valid: false, reason: "Invalid URL" };
  }
}

export function validateRedirectUrl(
  redirectTo: string,
  allowedOrigins: string[] = [],
): { valid: boolean; reason?: string } {
  // Redirect URLs must be relative or to allowed origins
  if (
    redirectTo.startsWith("/") &&
    !redirectTo.startsWith("//") &&
    // biome-ignore lint/suspicious/noControlCharactersInRegex: reject control and backslash characters in redirect URLs
    !/[\\\u0000-\u001f]/.test(redirectTo)
  ) {
    // Relative URL - always safe
    return { valid: true };
  }

  if (redirectTo.startsWith("http://") || redirectTo.startsWith("https://")) {
    try {
      const url = new URL(redirectTo);
      const urlOrigin = url.origin;

      if (!url.username && !url.password && allowedOrigins.includes(urlOrigin)) {
        return { valid: true };
      }

      return { valid: false, reason: "Origin not in allowlist" };
    } catch (_error) {
      return { valid: false, reason: "Invalid redirect URL" };
    }
  }

  return { valid: false, reason: "Invalid redirect URL" };
}
