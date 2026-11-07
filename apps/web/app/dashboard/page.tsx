import { OverviewMetrics } from "@/components/overview-metrics";
import { authClient } from "@/lib/auth-client";

export default async function DashboardPage() {
  // TODO: Get session and project context
  // For now, show sample metrics

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Overview</h1>
        <p className="mt-2 text-muted-foreground">
          Monitor your AI agent efficiency and waste patterns
        </p>
      </div>

      <OverviewMetrics />

      <div className="rounded-lg border border-border bg-card p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Getting Started</h3>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>
            ✓ <strong>No traces ingested yet.</strong> Start by integrating the SDK or uploading
            traces.
          </p>
          <p>
            <a href="/dashboard/settings" className="text-primary hover:underline">
              View API keys and ingest options →
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
