import { BarChart3, Download, FileText, TrendingDown } from "lucide-react";

interface ReportSection {
  title: string;
  description: string;
  findings: number;
  savings: number;
}

const reportSections: ReportSection[] = [
  {
    title: "Inefficient Loops",
    description: "Agent loops repeating with minimal progress toward task completion",
    findings: 18,
    savings: 47.32,
  },
  {
    title: "Uncached Repetition",
    description: "Repeated prompt prefixes and context that could be cached",
    findings: 245,
    savings: 31.45,
  },
  {
    title: "Context Bloat",
    description: "Tool results, previous turns, or context exceeding actual need",
    findings: 89,
    savings: 22.18,
  },
  {
    title: "Redundant Calls",
    description: "Repeated tool calls for the same information in one trace",
    findings: 34,
    savings: 18.92,
  },
];

export default function ReportPage() {
  const totalSavings = reportSections.reduce((sum, s) => sum + s.savings, 0);
  const totalFindings = reportSections.reduce((sum, s) => sum + s.findings, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Waste Report</h1>
          <p className="mt-2 text-muted-foreground">
            Monthly waste analysis with actionable recommendations
          </p>
        </div>
        <div className="flex gap-2">
          <button className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-muted transition-colors">
            <Download size={16} />
            Export PDF
          </button>
          <button className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-muted transition-colors">
            <FileText size={16} />
            Export Markdown
          </button>
        </div>
      </div>

      {/* Executive Summary */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Executive Summary</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-sm text-muted-foreground">Estimated Monthly Savings</p>
            <p className="mt-2 text-3xl font-bold text-green-600 dark:text-green-400">
              ${totalSavings.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Total Waste Issues</p>
            <p className="mt-2 text-3xl font-bold text-foreground">{totalFindings}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Reduction Potential</p>
            <p className="mt-2 text-3xl font-bold text-foreground">23%</p>
            <p className="text-xs text-muted-foreground mt-1">vs. current spend</p>
          </div>
        </div>

        <div className="mt-6 p-4 rounded-lg bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800">
          <p className="text-sm text-blue-900 dark:text-blue-100">
            <strong>Recommendation:</strong> Address high-severity findings first. Implementing loop
            prevention and caching strategies could reduce monthly spend by ~$79.77.
          </p>
        </div>
      </div>

      {/* Findings by Category */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">Findings by Category</h2>

        {reportSections.map((section, i) => (
          <div
            key={i}
            className="rounded-lg border border-border bg-card p-6 hover:bg-card/80 transition-colors"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h3 className="text-base font-semibold text-foreground">{section.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{section.description}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  ${section.savings.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground">potential savings</p>
              </div>
            </div>

            <div className="flex items-center gap-4 pt-3 border-t border-border">
              <div className="flex items-center gap-2">
                <BarChart3 size={16} className="text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">{section.findings}</span>
                <span className="text-sm text-muted-foreground">occurrences</span>
              </div>
              <div className="flex-1" />
              <a href="/dashboard/findings" className="text-sm text-primary hover:underline">
                View findings →
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Implementation Roadmap */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Implementation Roadmap</h2>

        <div className="space-y-4">
          <div className="relative pb-4 pl-6 border-l-2 border-primary">
            <div className="absolute w-3 h-3 bg-primary rounded-full -left-[7px] top-1" />
            <h4 className="font-medium text-foreground">Phase 1: Quick Wins (1-2 weeks)</h4>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              <li>• Enable prompt caching for repeated prefixes</li>
              <li>• Reduce context window requirements in tool results</li>
              <li>
                • Estimated savings: <strong>$31.45/mo</strong>
              </li>
            </ul>
          </div>

          <div className="relative pb-4 pl-6 border-l-2 border-muted">
            <div className="absolute w-3 h-3 bg-muted rounded-full -left-[7px] top-1" />
            <h4 className="font-medium text-foreground">
              Phase 2: Architecture Changes (2-4 weeks)
            </h4>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              <li>• Implement loop detection and prevention</li>
              <li>• Add retry budgets and early termination</li>
              <li>
                • Estimated savings: <strong>$47.32/mo</strong>
              </li>
            </ul>
          </div>

          <div className="relative pl-6 border-l-2 border-muted">
            <div className="absolute w-3 h-3 bg-muted rounded-full -left-[7px] top-1" />
            <h4 className="font-medium text-foreground">Phase 3: Fine-tuning (Ongoing)</h4>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              <li>• Monitor model choice and inference costs</li>
              <li>• Optimize tool usage patterns</li>
              <li>
                • Estimated savings: <strong>$1.00+/mo (cumulative)</strong>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Benchmarks */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Industry Benchmarks</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Metric</th>
                <th className="px-4 py-2 text-right font-medium text-muted-foreground">
                  Your Value
                </th>
                <th className="px-4 py-2 text-right font-medium text-muted-foreground">
                  Industry Avg
                </th>
                <th className="px-4 py-2 text-right font-medium text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border hover:bg-muted/50">
                <td className="px-4 py-3 text-foreground">Cost Per Task (CPST)</td>
                <td className="px-4 py-3 text-right text-foreground font-medium">$0.042</td>
                <td className="px-4 py-3 text-right text-muted-foreground">$0.055</td>
                <td className="px-4 py-3 text-right">
                  <span className="inline-flex items-center rounded-full bg-green-50 dark:bg-green-950 px-2 py-1 text-xs font-medium text-green-700 dark:text-green-400">
                    ✓ Above Average
                  </span>
                </td>
              </tr>
              <tr className="border-b border-border hover:bg-muted/50">
                <td className="px-4 py-3 text-foreground">Success Rate</td>
                <td className="px-4 py-3 text-right text-foreground font-medium">94.2%</td>
                <td className="px-4 py-3 text-right text-muted-foreground">91.0%</td>
                <td className="px-4 py-3 text-right">
                  <span className="inline-flex items-center rounded-full bg-green-50 dark:bg-green-950 px-2 py-1 text-xs font-medium text-green-700 dark:text-green-400">
                    ✓ Good
                  </span>
                </td>
              </tr>
              <tr className="border-b border-border hover:bg-muted/50">
                <td className="px-4 py-3 text-foreground">Loop Occurrences</td>
                <td className="px-4 py-3 text-right text-foreground font-medium">18/mo</td>
                <td className="px-4 py-3 text-right text-muted-foreground">8/mo</td>
                <td className="px-4 py-3 text-right">
                  <span className="inline-flex items-center rounded-full bg-red-50 dark:bg-red-950 px-2 py-1 text-xs font-medium text-red-700 dark:text-red-400">
                    ✗ Below Average
                  </span>
                </td>
              </tr>
              <tr className="hover:bg-muted/50">
                <td className="px-4 py-3 text-foreground">Caching Adoption</td>
                <td className="px-4 py-3 text-right text-foreground font-medium">5%</td>
                <td className="px-4 py-3 text-right text-muted-foreground">42%</td>
                <td className="px-4 py-3 text-right">
                  <span className="inline-flex items-center rounded-full bg-red-50 dark:bg-red-950 px-2 py-1 text-xs font-medium text-red-700 dark:text-red-400">
                    ✗ Low
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Export CTA */}
      <div className="rounded-lg border border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-foreground">Export This Report</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Share the full analysis with your team in PDF or Markdown format
            </p>
          </div>
          <div className="flex gap-2">
            <button className="inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity">
              <Download size={16} />
              Export PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
