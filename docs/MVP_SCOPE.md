# MVP Scope

Target: usable by design partners in 8 weeks of focused solo work with Claude Code. Public launch after week 10.

## 1. MVP promise

"Point your traces at LeanLoop. Within an hour, see your cost per successful task, your top waste patterns in dollars, and a verified fix for the biggest one."

## 2. In scope (P0 from PRODUCT_REQUIREMENTS.md)

| Area | Included |
|---|---|
| Auth & tenancy | Magic link + GitHub OAuth, workspaces, projects, roles, ingest keys |
| Ingest | Native JSON API, OTLP/HTTP, JSONL upload, idempotency, redaction, payload modes, cost computation |
| Outcomes | SDK/API success signal, late outcomes, inferred fallback |
| Analysis | Trace assembly, 8 detectors (D1 to D8 in DETECTORS_SPEC.md), finding aggregation, impact estimates, CPST rollups |
| UI | Onboarding wizard, Overview (CPST), Waste Report, Findings list/detail, Trace viewer (minimal), Replay Lab, Settings |
| Replay Lab | Model swap, context trim, tool schema pruning, max token cap; OpenAI + Anthropic adapters; BYOK; LLM judge + deterministic checks |
| Fix delivery | Patch export (Markdown + code snippets) |
| CLI | `audit`, `login`, `push` |
| SDK | TypeScript: init, OpenAI and Anthropic wrappers, task helper, tool span helper |
| Billing | Plan limits enforced (manual plan assignment; Polar billing is P1) |

## 3. Out of scope for MVP

- Python SDK (Phase 7). Python users use OTLP via OpenInference or OpenLLMetry instrumentation.
- Langfuse and LangSmith importers (Langfuse in Phase 7).
- GitHub App and CI check (Phase 7).
- Guard runtime: budgets, loop breakers, step policies (Phase 8).
- Request-level model router or gateway (not planned; partner instead).
- Self-hosting, SAML, audit logs (Phase 9).
- VS Code extension (Phase 9).
- ClickHouse (only when Postgres limits hit; see TECHNICAL_ARCHITECTURE.md section 9).
- Fine-tuning or distillation features.

## 4. Acceptance criteria

1. A new user signs up, creates a project, sends spans via the TS SDK from the example agent, and sees a Waste Report in under 15 minutes of active work.
2. `npx leanloop audit examples/traces/wasteful-agent.jsonl` prints at least 5 findings with dollar estimates in under 10 seconds for 50k spans.
3. OTLP traces from an OpenInference instrumented Python LangGraph agent appear as traces with correct LLM and tool spans.
4. A Replay experiment on 30 spans swapping `claude-opus-*` to `claude-haiku-*` completes in under 3 minutes with verdict, cost delta and per-pair view.
5. Tenant isolation test suite passes: user in workspace A receives 404 for any resource in workspace B across every route.
6. With payload mode `hash_only`, no prompt or completion text exists in any database table or object storage.
7. Detectors package coverage over 90%; every detector has positive and negative fixtures.
8. Lighthouse accessibility score over 90 on Overview, Findings, Replay pages.

## 5. Demo script (for design partner calls)

1. Run `npx leanloop audit` on their exported traces live on the call.
2. Show the top finding with dollars.
3. Run Replay on 30 spans with their key.
4. Export the patch.
5. Ask: "Would you ship this? What else would you need?"
