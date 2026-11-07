export default function PrivacyDocs() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">Privacy Policy</h1>
        <p className="text-lg text-muted-foreground">
          How we collect, use, and protect your data
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">What Data We Collect</h2>
        <div className="space-y-3">
          <div>
            <h3 className="font-semibold mb-1">Account Data</h3>
            <p className="text-sm text-muted-foreground">
              Email, name, organization, workspace settings. Used for authentication and account management.
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-1">Trace Data</h3>
            <p className="text-sm text-muted-foreground">
              You send us traces containing span information (timestamps, token counts, costs, model names).
              Payload content is optional and redacted before storage.
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-1">Usage Data</h3>
            <p className="text-sm text-muted-foreground">
              API calls, spans ingested, traces processed. Used for billing and analytics.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">What We Do NOT Collect</h2>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>✓ We do NOT store customer payload content by default</li>
          <li>✓ We do NOT use your data for training AI models</li>
          <li>✓ We do NOT share data with third parties (except via your integrations)</li>
          <li>✓ We do NOT use cookies for tracking (only for session management)</li>
          <li>✓ We do NOT sell your data</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Data Retention</h2>
        <table className="w-full text-sm border border-border">
          <tbody className="divide-y">
            <tr className="divide-x bg-muted">
              <td className="p-3 font-semibold">Data Type</td>
              <td className="p-3 font-semibold">Retention Period</td>
            </tr>
            <tr className="divide-x">
              <td className="p-3">Traces & Spans</td>
              <td className="p-3">90 days (automatic deletion)</td>
            </tr>
            <tr className="divide-x">
              <td className="p-3">Findings</td>
              <td className="p-3">Until you delete or project deleted</td>
            </tr>
            <tr className="divide-x">
              <td className="p-3">Account Data</td>
              <td className="p-3">Until workspace deleted</td>
            </tr>
            <tr className="divide-x">
              <td className="p-3">Usage Logs</td>
              <td className="p-3">30 days</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Your Rights</h2>
        <div className="space-y-3">
          <div>
            <h3 className="font-semibold mb-1">Right to Access</h3>
            <p className="text-sm text-muted-foreground">
              You can download all your data from your dashboard.
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-1">Right to Delete</h3>
            <p className="text-sm text-muted-foreground">
              You can delete individual projects or your entire workspace. All associated data is permanently
              deleted.
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-1">Right to Portability</h3>
            <p className="text-sm text-muted-foreground">
              You can export all your traces and findings in standard formats (JSON, JSONL, CSV).
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-1">Right to Object</h3>
            <p className="text-sm text-muted-foreground">
              You can opt out of non-essential processing at any time.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">GDPR & CCPA</h2>
        <p className="text-muted-foreground mb-4">
          LeanLoop is designed to comply with GDPR (EU) and CCPA (California) regulations:
        </p>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>✓ Data Processing Agreement (DPA) available for enterprise customers</li>
          <li>✓ Legitimate interest declared for analytics</li>
          <li>✓ Consent obtained for marketing communications</li>
          <li>✓ 30-day deletion timeline after request</li>
          <li>✓ Personal data minimization by design</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Third-Party Services</h2>
        <p className="text-muted-foreground mb-4">
          LeanLoop uses the following third-party services:
        </p>
        <table className="w-full text-sm border border-border">
          <tbody className="divide-y">
            <tr className="divide-x bg-muted">
              <td className="p-3 font-semibold">Service</td>
              <td className="p-3 font-semibold">Purpose</td>
            </tr>
            <tr className="divide-x">
              <td className="p-3">PostgreSQL (managed)</td>
              <td className="p-3">Database storage</td>
            </tr>
            <tr className="divide-x">
              <td className="p-3">S3 / MinIO</td>
              <td className="p-3">Payload storage</td>
            </tr>
            <tr className="divide-x">
              <td className="p-3">Anthropic Claude API</td>
              <td className="p-3">Finding explanations (optional)</td>
            </tr>
            <tr className="divide-x">
              <td className="p-3">GitHub / Google OAuth</td>
              <td className="p-3">Authentication</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Contact Us</h2>
        <p className="text-sm text-muted-foreground">
          For privacy questions or data requests, please email{" "}
          <code className="bg-muted px-2 py-1 rounded">privacy@leanloop.dev</code>
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Changes to This Policy</h2>
        <p className="text-sm text-muted-foreground">
          We may update this privacy policy from time to time. We will notify you of material changes via
          email or through the dashboard.
        </p>
      </section>
    </div>
  );
}
