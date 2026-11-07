# Product Vision

## Mission

Make every AI agent pay only for the work it needs to do.

## Vision (3 to 5 years)

LeanLoop becomes the efficiency layer for AI software. Every team building agents runs a LeanLoop check in CI, the same way they run tests and type checks. Each pull request shows its impact on cost per successful task. Each production agent runs with budgets and step policies proven against real traffic.

## Principles

1. Cost per successful task over cost per token. A cheaper call producing a failed task is waste, not savings.
2. Prove before you change. No recommendation reaches a user without evidence spans. No fix ships as "verified" without a replay verdict.
3. Work alongside, never replace. Ingest from OpenTelemetry, Langfuse and LangSmith. No forced gateway migration.
4. Developer in control. LeanLoop proposes patches and pull requests. Automatic runtime changes only after explicit opt-in per policy.
5. Deterministic first, AI second. Detectors use rules and statistics so results are explainable and cheap. LLMs explain findings and judge replays, not detect waste.
6. Privacy by default. Redaction at the edge, BYOK for replays, no training on customer content.
7. Dollars on every screen. Every finding states monthly savings and confidence.

## What LeanLoop is not

- Not an IDE, chatbot or agent framework.
- Not an LLM gateway or proxy (MVP).
- Not a general eval platform.
- Not a generic token usage dashboard.

## Product surfaces

| Surface | Purpose | Phase |
|---|---|---|
| Web app | Waste Report, Findings, Replay Lab, CPST dashboard | MVP |
| CLI `leanloop` | Offline audit of trace files, CI budget check | MVP (audit), Phase 7 (CI) |
| TypeScript SDK | Tracing helpers, task success signal, redaction | MVP |
| Python SDK | Same as TS | Phase 7 |
| OTLP endpoint | Zero-code ingest from existing OpenTelemetry setups | MVP |
| GitHub App | Open fix PRs, comment CPST deltas on PRs | Phase 7 |
| Guard runtime | Budgets, loop breakers, step model policies in SDK | Phase 8 |
| VS Code extension | Inline findings next to prompt and tool code | Phase 9 |
| Self-hosted | Docker Compose and Helm | Phase 9 |

## North star metric

Verified monthly savings delivered across all customers (USD), measured as CPST reduction times successful task volume, on fixes with a passing replay verdict.

## Supporting metrics

- Time to first finding (target: under 60 minutes from signup).
- Findings accepted rate (target: over 30%).
- Fixes shipped per active workspace per month.
- Replay pass rate for recommended fixes (target: over 70%).
