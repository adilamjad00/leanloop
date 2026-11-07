export default function SecurityDocs() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">Security</h1>
        <p className="text-lg text-muted-foreground">
          How LeanLoop protects your data and your customers' data
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Multi-Tenant Isolation</h2>
        <p className="text-muted-foreground">
          Each workspace is completely isolated. Database queries filter by workspace_id at the repository
          layer. Cross-workspace access is impossible:
        </p>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>✓ Projects, API keys, traces, findings are workspace-scoped</li>
          <li>✓ No shared caches across workspaces</li>
          <li>✓ Provider credentials encrypted per workspace</li>
          <li>✓ Comprehensive test suite verifies isolation</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Transport Security</h2>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>✓ TLS 1.3+ for all connections</li>
          <li>✓ HSTS enabled (1 year max-age with preload)</li>
          <li>✓ Certificate pinning recommended for SDK usage</li>
          <li>✓ No unencrypted HTTP fallback</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Authentication</h2>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>✓ API keys validated on every request</li>
          <li>✓ OAuth2 for user login (GitHub, Google)</li>
          <li>✓ Magic link email auth available</li>
          <li>✓ Sessions use secure, HttpOnly cookies</li>
          <li>✓ Token expiration enforced</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Data Protection</h2>
        <div className="space-y-3">
          <div>
            <h3 className="font-semibold mb-1">At Rest</h3>
            <p className="text-sm text-muted-foreground">
              Provider API keys encrypted with AES-256-GCM (envelope encryption). Each credential has unique
              DEK, encrypted with workspace KEK.
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-1">In Transit</h3>
            <p className="text-sm text-muted-foreground">
              All data sent via HTTPS/TLS. SDK uses SDK authentication (bearer token in Authorization header).
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-1">Redaction</h3>
            <p className="text-sm text-muted-foreground">
              SDK redacts sensitive fields before sending (configurable). Payload content never logged or
              cached.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">API Security</h2>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>✓ SSRF guard prevents requests to internal IPs</li>
          <li>✓ Rate limiting (1000 req/min per key)</li>
          <li>✓ Content-Security-Policy headers enforced</li>
          <li>✓ No HTML in JSON responses (XSS protection)</li>
          <li>✓ Input validation with Zod schemas</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Compliance & Auditing</h2>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>✓ GDPR compliant (user deletion, data portability)</li>
          <li>✓ CCPA compliant (right to delete, opt-out)</li>
          <li>✓ 90-day data retention with daily cleanup</li>
          <li>✓ Structured logging for audit trail</li>
          <li>✓ No customer payload data in logs</li>
        </ul>
      </section>

      <section className="bg-yellow-50 dark:bg-yellow-950 rounded-lg p-6 space-y-2">
        <h3 className="font-semibold">⚠️ Important Notes</h3>
        <ul className="space-y-1 text-sm text-muted-foreground">
          <li>
            • Keep your API keys secret. Rotate them periodically.
          </li>
          <li>
            • Do not commit API keys to version control.
          </li>
          <li>
            • Use separate API keys for development, staging, and production.
          </li>
          <li>
            • Enable redaction for PII in your traces.
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Reporting Security Issues</h2>
        <p className="text-sm text-muted-foreground">
          If you discover a security vulnerability, please email{" "}
          <code className="bg-muted px-2 py-1 rounded">security@leanloop.dev</code>. Please do not
          publicly disclose the vulnerability until we have had a chance to patch it (30-day responsible
          disclosure window).
        </p>
      </section>
    </div>
  );
}
