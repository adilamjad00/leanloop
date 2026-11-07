import { describe, it, expect } from "vitest";
import { validateUrl, validateRedirectUrl } from "./ssrf-guard";

describe("SSRF Guard", () => {
  describe("validateUrl", () => {
    it("should allow legitimate external URLs", () => {
      const result = validateUrl("https://api.anthropic.com/v1/messages");
      expect(result.valid).toBe(true);
    });

    it("should block localhost", () => {
      const result = validateUrl("http://localhost:8000");
      expect(result.valid).toBe(false);
      expect(result.reason).toContain("Internal");
    });

    it("should block 127.0.0.1", () => {
      const result = validateUrl("http://127.0.0.1:3000");
      expect(result.valid).toBe(false);
    });

    it("should block private IP ranges 10.0.0.0/8", () => {
      expect(validateUrl("http://10.0.0.1").valid).toBe(false);
      expect(validateUrl("http://10.255.255.255").valid).toBe(false);
    });

    it("should block private IP ranges 172.16.0.0/12", () => {
      expect(validateUrl("http://172.16.0.1").valid).toBe(false);
      expect(validateUrl("http://172.31.255.255").valid).toBe(false);
    });

    it("should block private IP ranges 192.168.0.0/16", () => {
      expect(validateUrl("http://192.168.0.1").valid).toBe(false);
      expect(validateUrl("http://192.168.255.255").valid).toBe(false);
    });

    it("should block AWS metadata endpoint", () => {
      const result = validateUrl("http://169.254.169.254/latest/meta-data/");
      expect(result.valid).toBe(false);
    });

    it("should block file:// protocol", () => {
      const result = validateUrl("file:///etc/passwd");
      expect(result.valid).toBe(false);
      expect(result.reason).toContain("protocol");
    });

    it("should block gopher:// protocol", () => {
      const result = validateUrl("gopher://internal.server");
      expect(result.valid).toBe(false);
    });

    it("should block dict:// protocol", () => {
      const result = validateUrl("dict://localhost:11211");
      expect(result.valid).toBe(false);
    });

    it("should block ldap:// protocol", () => {
      const result = validateUrl("ldap://internal.ldap");
      expect(result.valid).toBe(false);
    });

    it("should reject invalid URLs", () => {
      const result = validateUrl("not a valid url");
      expect(result.valid).toBe(false);
    });

    it("should allow HTTPS", () => {
      const result = validateUrl("https://example.com/path");
      expect(result.valid).toBe(true);
    });

    it("should allow HTTP", () => {
      const result = validateUrl("http://example.com/path");
      expect(result.valid).toBe(true);
    });

    it("should handle IPv6 localhost", () => {
      const result = validateUrl("http://[::1]:8000");
      expect(result.valid).toBe(false);
    });
  });

  describe("validateRedirectUrl", () => {
    it("should allow relative URLs", () => {
      const result = validateRedirectUrl("/dashboard");
      expect(result.valid).toBe(true);
    });

    it("should allow relative URLs with query params", () => {
      const result = validateRedirectUrl("/callback?code=xyz");
      expect(result.valid).toBe(true);
    });

    it("should block open redirect when URL is external without allowlist", () => {
      const result = validateRedirectUrl("https://evil.com");
      expect(result.valid).toBe(false);
      expect(result.reason).toContain("allowlist");
    });

    it("should allow URLs in allowlist", () => {
      const result = validateRedirectUrl("https://app.example.com/callback", [
        "https://app.example.com",
      ]);
      expect(result.valid).toBe(true);
    });

    it("should block URLs not in allowlist", () => {
      const result = validateRedirectUrl("https://evil.com", [
        "https://app.example.com",
      ]);
      expect(result.valid).toBe(false);
    });

    it("should reject invalid URLs", () => {
      const result = validateRedirectUrl("not a valid url");
      expect(result.valid).toBe(false);
    });

    it("should block protocol-relative URLs", () => {
      const result = validateRedirectUrl("//evil.com");
      expect(result.valid).toBe(false);
    });
  });

  describe("Common Attack Patterns", () => {
    it("should block IP spoofing with port", () => {
      expect(validateUrl("http://127.0.0.1:@example.com").valid).toBe(false);
    });

    it("should block URL encoding bypass", () => {
      // %2e%2e = ..
      expect(validateUrl("http://127.0.0.1%3A8000").valid).toBe(false);
    });

    it("should block data: scheme", () => {
      expect(validateUrl("data:text/html,<script>alert(1)</script>").valid).toBe(false);
    });
  });
});
