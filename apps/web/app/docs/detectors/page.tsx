export default function DetectorsDocs() {
  const detectors = [
    {
      id: "D1",
      name: "Loops",
      slug: "d1-loop",
      impact: "High",
      description: "Agent repeating the same steps without progress",
      example: "Calling the same API 5 times with identical parameters",
      fix: "Add loop detection and early exit logic",
    },
    {
      id: "D2",
      name: "Redundant Tool Calls",
      slug: "d2-redundant",
      impact: "High",
      description: "Same tool invoked multiple times for the same purpose",
      example: "Querying database twice for the same data",
      fix: "Cache results or consolidate into single call",
    },
    {
      id: "D3",
      name: "Uncached Prompts",
      slug: "d3-caching",
      impact: "Medium",
      description: "Repeated prompt prefix sent with each LLM call",
      example: "Same system prompt sent 10 times (10KB each)",
      fix: "Enable prompt caching to reuse prefix",
    },
    {
      id: "D4",
      name: "Oversized Context",
      slug: "d4-oversized",
      impact: "Medium",
      description: "Context window much larger than necessary",
      example: "Including 50KB of documentation when 5KB suffices",
      fix: "Trim context to essential information only",
    },
    {
      id: "D5",
      name: "Long Trajectories",
      slug: "d5-trajectory",
      impact: "Medium",
      description: "Agent exploring excessively before making decision",
      example: "100 tool calls to answer a simple question",
      fix: "Add constraints on exploration depth",
    },
    {
      id: "D6",
      name: "Oversized Tool Results",
      slug: "d6-tool-result",
      impact: "Low",
      description: "Tool outputs include unnecessary data",
      example: "Full database record when only ID needed",
      fix: "Tool should return minimal required data",
    },
    {
      id: "D7",
      name: "Unused Tools",
      slug: "d7-unused",
      impact: "Low",
      description: "Tool definitions provided but never used",
      example: "20 tool definitions, agent only uses 3",
      fix: "Remove unused tools from definition set",
    },
    {
      id: "D8",
      name: "Retry Storms",
      slug: "d8-retry",
      impact: "Medium",
      description: "Rapid retries without strategy change",
      example: "Retrying same call 50 times, each failing identically",
      fix: "Add exponential backoff and failure analysis",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">8 Waste Detectors</h1>
        <p className="text-lg text-muted-foreground">
          LeanLoop identifies 8 specific patterns of waste in AI agent execution
        </p>
      </div>

      <div className="space-y-4">
        {detectors.map((detector) => (
          <div
            key={detector.id}
            className="border border-border rounded-lg p-6 hover:bg-muted/50 transition space-y-3"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-semibold bg-primary/10 px-2 py-1 rounded">
                    {detector.id}
                  </span>
                  <h3 className="text-xl font-semibold">{detector.name}</h3>
                </div>
                <p className="text-sm text-muted-foreground">{detector.description}</p>
              </div>
              <span
                className={`text-xs font-semibold px-2 py-1 rounded ${
                  detector.impact === "High"
                    ? "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-100"
                    : detector.impact === "Medium"
                      ? "bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-100"
                      : "bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-100"
                }`}
              >
                {detector.impact} Impact
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-semibold mb-1">Example</p>
                <p className="text-muted-foreground italic">{detector.example}</p>
              </div>
              <div>
                <p className="font-semibold mb-1">Fix</p>
                <p className="text-muted-foreground italic">{detector.fix}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-muted rounded-lg p-6 space-y-3">
        <h2 className="text-xl font-semibold">Confidence Levels</h2>
        <p className="text-sm text-muted-foreground">
          Each finding is rated with confidence based on:
        </p>
        <ul className="space-y-2 text-sm">
          <li>
            <strong>Detection Certainty:</strong> How clear is the pattern?
          </li>
          <li>
            <strong>Occurrence Count:</strong> How many times does it happen?
          </li>
          <li>
            <strong>Cost Impact:</strong> How much money could be saved?
          </li>
        </ul>
        <p className="text-sm text-muted-foreground pt-2">
          High confidence findings are safe to act on. Medium/low confidence findings warrant review
          before making changes.
        </p>
      </div>

      <div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-6 space-y-2">
        <h3 className="font-semibold">🎯 Typical Savings</h3>
        <ul className="space-y-1 text-sm text-muted-foreground">
          <li>• D1 (Loops): 20-60% cost reduction</li>
          <li>• D2 (Redundant): 15-40% cost reduction</li>
          <li>• D3 (Caching): 30-50% cost reduction (with prompt caching enabled)</li>
          <li>• Combined optimizations typically yield 20-30% CPST improvement</li>
        </ul>
      </div>
    </div>
  );
}
