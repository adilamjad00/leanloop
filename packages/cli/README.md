# leanloop

Find waste in AI agent traces and price it in dollars per month.

```bash
npx @leanloop/cli audit ./traces.jsonl
```

## Usage

```bash
leanloop audit <file.jsonl> [--format table|json|md] [--limit 10]
```

The CLI streams a JSONL trace export, runs the waste detectors locally, and
prints ranked findings with estimated monthly savings. It reads the same
detector and analysis packages as the hosted product, and it never uploads your
traces.

## Output formats

- `table` (default): human-readable summary for a terminal.
- `json`: machine-readable findings for CI or scripts.
- `md`: Markdown suitable for a PR or report.

## Links

- Product and docs: <https://leanloop7.vercel.app>
- Repository: <https://github.com/adilamjad00/leanloop>

## License

MIT
