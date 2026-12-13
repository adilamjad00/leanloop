export default function CliDocs() {
  return (
    <article className="space-y-6">
      <h1>Offline CLI audit</h1>
      <p>
        From the repository root, build the CLI and audit the bundled JSONL sample. The audit reads
        the file locally.
      </p>
      <pre>{`pnpm --filter @leanloop/cli build
node packages/cli/dist/cli.js audit examples/traces/wasteful-agent.jsonl --format table`}</pre>
      <p>
        Use <code>--format json</code> or <code>--format md</code> to save a report, and{" "}
        <code>--limit</code> to limit the findings shown.
      </p>
    </article>
  );
}
