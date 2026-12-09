import Link from "next/link";

export default function DocsHome() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-4">LeanLoop Documentation</h1>
        <p className="text-lg text-muted-foreground">
          Optimize your AI agents, reduce costs by 20-30%, and understand where waste happens.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="border border-border rounded-lg p-6 hover:bg-muted/50 transition">
          <h3 className="font-semibold mb-2">🚀 Quickstart</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Get up and running in 5 minutes with LeanLoop.
          </p>
          <Link href="/docs/quickstart" className="text-primary hover:underline text-sm">
            Start here →
          </Link>
        </div>

        <div className="border border-border rounded-lg p-6 hover:bg-muted/50 transition">
          <h3 className="font-semibold mb-2">📚 Detectors</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Learn about the 8 waste detectors and how they identify inefficiencies.
          </p>
          <Link href="/docs/detectors" className="text-primary hover:underline text-sm">
            Explore →
          </Link>
        </div>

        <div className="border border-border rounded-lg p-6 hover:bg-muted/50 transition">
          <h3 className="font-semibold mb-2">🔌 Integration</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Integrate via SDK, OpenTelemetry, REST API, or CLI.
          </p>
          <Link href="/docs/sdk" className="text-primary hover:underline text-sm">
            Choose your integration →
          </Link>
        </div>

        <div className="border border-border rounded-lg p-6 hover:bg-muted/50 transition">
          <h3 className="font-semibold mb-2">🔐 Privacy</h3>
          <p className="text-sm text-muted-foreground mb-4">
            How we protect your data and your customers' data.
          </p>
          <Link href="/docs/privacy" className="text-primary hover:underline text-sm">
            Learn more →
          </Link>
        </div>
      </div>

      <div className="border-t border-border pt-8">
        <h2 className="text-2xl font-semibold mb-4">What is LeanLoop?</h2>
        <p className="text-muted-foreground mb-4">
          LeanLoop detects waste in AI agents through real-time trace analysis. It identifies loops,
          redundant calls, uncached prompts, oversized contexts, and more—then calculates cost
          impact and suggests fixes.
        </p>
        <p className="text-muted-foreground mb-4">
          The platform measures success via <strong>Cost Per Successful Task (CPST)</strong>, a
          metric that combines cost efficiency with outcome quality.
        </p>
      </div>

      <div className="bg-muted rounded-lg p-6">
        <h3 className="font-semibold mb-2">Core Concepts</h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>
            <strong>Trace:</strong> A complete record of an agent run, including all spans (LLM
            calls, tool invocations, logic branches).
          </li>
          <li>
            <strong>Detector:</strong> A rule engine that identifies specific waste patterns (e.g.,
            repeated tool calls, long context windows).
          </li>
          <li>
            <strong>Finding:</strong> A waste issue grouped by fingerprint, with estimated monthly
            savings and suggested fixes.
          </li>
          <li>
            <strong>CPST:</strong> Cost Per Successful Task = total cost / successful outcomes.
            Lower is better.
          </li>
          <li>
            <strong>Replay:</strong> Test a fix on historical traces to verify it improves cost
            without harming accuracy.
          </li>
        </ul>
      </div>
    </div>
  );
}
