# Development Roadmap

Calendar assumes one founder working full time with Claude Code. Adjust as needed. Week 0 starts the day this doc is approved.

| Phase | Weeks | Theme | Exit criteria |
|---|---|---|---|
| 0 | 0 to 2 (parallel with Phase 1) | Validate | 15 interviews, 5 design partners, 3 trace samples |
| 1 | 0 to 2 | Foundation + offline engine | Monorepo, DB, auth, detectors D1 to D8, CLI `audit` working on fixtures |
| 2 | 2 to 5 | Hosted pipeline | Ingest (native, OTLP, upload), assembly, detection, findings, CPST, TS SDK |
| 3 | 5 to 7 | Product UI | Onboarding, Overview, Waste Report, Findings, Trace viewer, Settings |
| 4 | 7 to 9 | Replay Lab + patches | Replay engine, judge, verdicts, patch export |
| 5 | 9 to 10 | Hardening + private beta | Security checks, isolation tests, perf tests, docs site, 5 partners live |
| 6 | 10 to 14 | Launch | Public CLI, Stripe, Show HN, State of Agent Waste report |
| 7 | 14 to 20 | Growth features | Python SDK, Langfuse importer, GitHub App PRs, CI check, Slack alerts, fix verification |
| 8 | 20 to 30 | Guard runtime | Budgets, loop breakers, step model policies in SDKs, policy rollout with canary |
| 9 | 30+ | Scale and enterprise | RLS, SAML, audit log, self-host, ClickHouse, VS Code extension, recommendation model from proven-fix data |

## Milestone checkpoints

- M1 (end week 2): `leanloop audit` finds known waste in `examples/traces/wasteful-agent.jsonl`. Show it to 3 interviewees.
- M2 (end week 5): Example agent sends data to local stack; findings appear in DB within 5 minutes.
- M3 (end week 7): First design partner sees a Waste Report on their own data.
- M4 (end week 9): First replay verdict on partner data.
- M5 (end week 14): 20 paying workspaces or a decision to pivot scope.

## Pivot triggers

- Partners view findings but never act after 4 weeks: shift to Guard runtime earlier (automatic enforcement over advice).
- Partners refuse to send payloads: lean into `hash_only` detectors and self-host earlier.
- Replay verdicts rarely pass: tighten D4 thresholds, focus on deterministic savings (D3, D7, D2, D8).
