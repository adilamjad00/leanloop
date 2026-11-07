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
  /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/, // 10.0.0.0/8
  /^172\.(1[6-9]|2[0-9]|3[01])\.\d{1,3}\.\d{1,3}$/, // 172.16.0.0/12
  /^192\.168\.\d{1,3}\.\d{1,3}$/, // 192.168.0.0/16
  /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/, // 127.0.0.0/8
];

function isBlockedIp(hostname: string): boolean {
  // Remove port if present
  const host = hostname.split(":")[0] ?? "";

  // Check exact matches
  if (BLOCKED_HOSTS.includes(host)) {
    return true;
  }

  // Check IP ranges
  return BLOCKED_RANGES.some((pattern) => pattern.test(host));
}

function isBlockedProtocol(url: string): boolean {
  const blocked = ["file://", "gopher://", "dict://", "ldap://", "ldaps://"];
  const protocol = new URL(url).protocol.toLowerCase();
  return blocked.includes(protocol);
}

export function validateUrl(urlString: string): { valid: boolean; reason?: string } {
  try {
    const url = new URL(urlString);

    // Check protocol
    if (isBlockedProtocol(urlString)) {
      return { valid: false, reason: "Blocked protocol" };
    }

    // Check hostname
    if (isBlockedIp(url.hostname)) {
      return { valid: false, reason: "Internal IP address blocked" };
    }

    // Only allow http and https
    if (!["http:", "https:"].includes(url.protocol)) {
      return { valid: false, reason: "Only http and https allowed" };
    }

    return { valid: true };
  } catch (error) {
    return { valid: false, reason: "Invalid URL" };
  }
}

export function validateRedirectUrl(
  redirectTo: string,
  allowedOrigins: string[] = [],
): { valid: boolean; reason?: string } {
  // Redirect URLs must be relative or to allowed origins
  if (redirectTo.startsWith("/")) {
    // Relative URL - always safe
    return { valid: true };
  }

  if (redirectTo.startsWith("http://") || redirectTo.startsWith("https://")) {
    try {
      const url = new URL(redirectTo);
      const urlOrigin = url.origin;

      if (allowedOrigins.includes(urlOrigin)) {
        return { valid: true };
      }

      return { valid: false, reason: "Origin not in allowlist" };
    } catch (error) {
      return { valid: false, reason: "Invalid redirect URL" };
    }
  }

  return { valid: false, reason: "Invalid redirect URL" };
}
