import { Metadata } from "next";

export const metadata: Metadata = {
  title: "LeanLoop Documentation",
  description: "Complete guide to LeanLoop AI agent optimization platform",
};

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="flex gap-8 max-w-7xl mx-auto px-4 py-8">
        {/* Sidebar Navigation */}
        <aside className="hidden md:flex flex-col w-64 border-r border-border pr-8">
          <nav className="space-y-4 sticky top-8">
            <div>
              <h3 className="font-semibold text-sm mb-2">Getting Started</h3>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>
                  <a href="/docs" className="hover:text-foreground">
                    Introduction
                  </a>
                </li>
                <li>
                  <a href="/docs/quickstart" className="hover:text-foreground">
                    Quickstart
                  </a>
                </li>
                <li>
                  <a href="/docs/installation" className="hover:text-foreground">
                    Installation
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-sm mb-2">Integration</h3>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>
                  <a href="/docs/sdk" className="hover:text-foreground">
                    TypeScript SDK
                  </a>
                </li>
                <li>
                  <a href="/docs/otlp" className="hover:text-foreground">
                    OpenTelemetry
                  </a>
                </li>
                <li>
                  <a href="/docs/api" className="hover:text-foreground">
                    REST API
                  </a>
                </li>
                <li>
                  <a href="/docs/cli" className="hover:text-foreground">
                    CLI Tool
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-sm mb-2">Detectors</h3>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>
                  <a href="/docs/detectors" className="hover:text-foreground">
                    Overview
                  </a>
                </li>
                <li>
                  <a href="/docs/detectors/d1-loop" className="hover:text-foreground">
                    D1: Loops
                  </a>
                </li>
                <li>
                  <a href="/docs/detectors/d2-redundant" className="hover:text-foreground">
                    D2: Redundancy
                  </a>
                </li>
                <li>
                  <a href="/docs/detectors/d3-caching" className="hover:text-foreground">
                    D3: Caching
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-sm mb-2">Privacy & Security</h3>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>
                  <a href="/docs/privacy" className="hover:text-foreground">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="/docs/security" className="hover:text-foreground">
                    Security
                  </a>
                </li>
                <li>
                  <a href="/docs/data-retention" className="hover:text-foreground">
                    Data Retention
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 prose prose-sm dark:prose-invert max-w-none">{children}</main>
      </div>
    </div>
  );
}
