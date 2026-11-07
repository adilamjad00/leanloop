# Implementation Plan

Phase by phase build guide for Claude Code. Each task has: goal, files, steps, done-when. Work top to bottom. One task per Claude Code session where possible. Commit after each task with the task id (`P1-T03: detectors D1 and D2`).

Before every session, Claude Code reads: `CLAUDE.md`, this file, and the docs listed in the task's "Read" line.

---

## Phase 1: Foundation and offline engine (weeks 0 to 2)

### P1-T01 Monorepo scaffold
Read: TECHNICAL_ARCHITECTURE.md sections 3 and 4.
Steps:
1. `pnpm init`, add `pnpm-workspace.yaml` with `apps/*`, `packages/*`, `examples/*`.
2. Add Turborepo with pipelines: `build`, `dev`, `lint`, `typecheck`, `test`.
3. Add `packages/config` with `tsconfig.base.json` (strict, `noUncheckedIndexedAccess`, ES2022, moduleResolution bundler) and Biome config.
4. Create empty packages: core, db, detectors, analysis, replay, sdk-ts, cli. Each with `package.json`, `src/index.ts`, `tsconfig.json`, Vitest config.
5. Add root scripts: `dev`, `build`, `lint`, `typecheck`, `test`, `db:migrate`, `db:generate`.
6. Add `.nvmrc` (Node 22 LTS), `.editorconfig`, `.gitignore`, `.env.example`.
7. GitHub Actions CI: install, lint, typecheck, test on PR.
Done when: `pnpm install && pnpm lint && pnpm typecheck && pnpm test` pass on a clean clone.

### P1-T02 Local infrastructure
Read: TECHNICAL_ARCHITECTURE.md section 10.
Steps:
1. `infra/docker-compose.yml` with postgres:16, redis:7, minio (+ bucket init), mailpit.
2. `.env.example` with all variables (DATABASE_URL, REDIS_URL, S3_*, KEK_BASE64, API_KEY_PEPPER, BETTER_AUTH_SECRET, RESEND_API_KEY, SENTRY_DSN).
3. `packages/core/src/env.ts`: Zod-validated env loader per app.
Done when: `docker compose -f infra/docker-compose.yml up -d` starts all services; env loader throws readable errors on missing vars.

### P1-T03 Core types and schemas
Read: API_DESIGN.md section 3, DETECTORS_SPEC.md section 1.
Steps:
1. `packages/core/src/schemas/ingest.ts`: Zod schemas for ingest batch, span, usage, request, response.
2. `packages/core/src/types/trace.ts`: `SpanNode`, `TraceGraph`, `DetectorHit`, `FixRecipe` exactly as in DETECTORS_SPEC.md.
3. `packages/core/src/hash.ts`: stable JSON normalization + sha256; message normalization (trim, collapse whitespace, drop volatile fields like ids and timestamps).
4. `packages/core/src/tokens.ts`: approximate token counter (chars/4 baseline, plus `js-tiktoken` for OpenAI models when available).
5. Unit tests for hashing stability and schema validation.
Done when: tests pass, types exported from `@leanloop/core`.

### P1-T04 Pricing table and cost engine
Read: TECHNICAL_ARCHITECTURE.md section 8.
Steps:
1. `packages/core/src/pricing/models.json` with current OpenAI, Anthropic, Google model prices. Verify each price against official pricing pages at build time and record `source` URL and `checkedAt` per entry.
2. `computeCost(span, at)` returns `{ costUsd, source }`, handling cache read and write tokens and reasoning tokens.
3. `normalizeModelId(raw)` with alias map (dated snapshots, provider prefixes like `anthropic/`).
4. Tests for each provider with cache tokens.
Done when: cost tests pass; unknown model returns `source: 'unknown'`.

### P1-T05 Trace assembly
Read: DETECTORS_SPEC.md section 1, PRODUCT_DOSSIER.md section 5.
Steps:
1. `packages/analysis/src/assemble.ts`: build `TraceGraph` from span rows, sort, link parents, derive task type (root span attribute, fallback root name), compute totals.
2. `inferOutcome(trace, detectorHits)` implementing the four-level fallback.
3. Tests with fixtures.
Done when: assembly handles missing parents, out-of-order spans, duplicate spans.

### P1-T06 Detectors D1 to D4
Read: DETECTORS_SPEC.md section 2.
Steps:
1. One file per detector in `packages/detectors/src/d1-loop.ts` etc. Export `id`, `version`, `defaultConfig`, `detect`.
2. Fixtures `__fixtures__/d1/positive-*.json`, `negative-*.json`.
3. Golden snapshot tests and fast-check property test (never throws).
Done when: coverage over 90% for these files.

### P1-T07 Detectors D5 to D8 + registry
Steps:
1. Implement D5 to D8 with fixtures and tests.
2. `packages/detectors/src/registry.ts`: list, enable/disable via config, `runAll(trace, config)`.
3. Benchmark test: 500-span trace under 20 ms for all detectors.
Done when: all detector tests and benchmark pass.

### P1-T08 Aggregation and impact
Read: DETECTORS_SPEC.md section 4.
Steps:
1. `packages/analysis/src/aggregate.ts`: group hits into finding drafts, compute savings, CPST delta, confidence, impact method string.
2. `packages/analysis/src/cpst.ts`: CPST math over trace summaries.
3. Finding title templates per detector.
Done when: unit tests cover low/medium/high confidence paths.

### P1-T09 Example wasteful agent and sample traces
Steps:
1. `examples/traces/generate.ts`: synthetic generator producing JSONL with controllable waste (loop rate, uncached prefix, unused tools, retry storms). Deterministic seed.
2. Generate `examples/traces/wasteful-agent.jsonl` (about 50k spans) and `clean-agent.jsonl`.
Done when: generator documented in a README in the folder.

### P1-T10 CLI audit
Read: API_DESIGN.md section 8.
Steps:
1. `packages/cli` with `commander`, `audit` command: stream-read JSONL (native or OTLP JSON), assemble per trace, run detectors, aggregate, print table (`cli-table3`), `--format json|md`.
2. Bin name `leanloop`, build with `tsup`, publishable as `leanloop` on npm.
3. Snapshot test on `wasteful-agent.jsonl` (top findings stable) and clean file (no high-severity findings).
Done when: `pnpm --filter leanloop exec leanloop audit ../../examples/traces/wasteful-agent.jsonl` prints at least 5 findings in under 10 s.

Milestone M1 reached. Demo the CLI to interviewees.

---

## Phase 2: Hosted pipeline (weeks 2 to 5)

### P2-T01 Database schema and migrations
Read: DATABASE_DESIGN.md.
Steps:
1. Drizzle schema files per section. Raw SQL migration for `spans` and `detector_hits` partitioning plus `ensure_partitions()` function.
2. `packages/db/src/client.ts` with pooled `pg` + Drizzle.
3. Tenant-scoped repositories: `createRepos(ctx: { workspaceId })` returning typed functions per entity. No raw table export from package index.
4. Seed script: demo workspace, project, API key (printed once).
Done when: `pnpm db:migrate` on fresh DB succeeds; isolation tests for repos pass (two workspaces).

### P2-T02 Auth in web
Read: SECURITY_AND_PRIVACY.md section 4.
Steps:
1. Next.js app in `apps/web` with Tailwind and shadcn/ui.
2. Better Auth with Drizzle adapter, organization plugin, magic link (Resend or mailpit locally), GitHub OAuth.
3. Middleware for protected routes; workspace switcher; create workspace on first login.
Done when: login via mailpit magic link works locally; session gives active workspace id.

### P2-T03 Projects and API keys
Steps:
1. Server actions: create project, list, update settings (payload mode, idle window, mutating tools, redaction rules).
2. API key creation (show once), list (prefix only), revoke.
3. Zod validation on all actions; role checks (viewer cannot write).
Done when: e2e Playwright test creates project and key.

### P2-T04 Fastify API skeleton
Steps:
1. `apps/api` with Fastify 5, zod type provider, pino with redaction, request ids, Sentry, health route.
2. Auth plugin: bearer key lookup (sha256 + pepper), Redis cache 60 s, scope check.
3. Rate limit plugin (Redis token bucket), quota check plugin.
4. Error handler producing API_DESIGN.md error shape.
Done when: auth and rate limit tests pass with Vitest + `fastify.inject`.

### P2-T05 Native ingest endpoint
Steps:
1. `POST /v1/ingest/spans`: gunzip with size cap, validate, redact (core redaction module shared with SDK), apply payload mode, compute hashes, tool def token sizes, cost.
2. Upload large payloads to S3 (gzip JSON), keep preview.
3. Enqueue `ingest-batch` job with normalized rows; return 202.
4. Increment usage counter.
Done when: 5k-span batch accepted under 150 ms p95 locally (excluding S3 latency mocked), invalid spans reported per index.

### P2-T06 Worker: ingest-batch, idle sweeper, assemble, detect, aggregate, rollup
Read: TECHNICAL_ARCHITECTURE.md section 5.
Steps:
1. `apps/worker` with BullMQ queues and processors as listed.
2. `ingest-batch`: COPY into spans, upsert traces.
3. Sweeper repeatable job; `assemble` uses `packages/analysis`; `detect` uses registry; `aggregate` debounced per project; `rollup` every 5 min; `partitions` daily.
4. Idempotency: jobs safe to retry.
5. Bull Board at `/admin/queues` behind basic auth.
Done when: integration test posts example traces to API, waits, and finds expected findings in DB.

### P2-T07 OTLP endpoint
Read: API_DESIGN.md OTLP mapping table.
Steps:
1. `POST /v1/otlp/v1/traces` accepting protobuf and JSON.
2. Mapping module with fixtures captured from OpenInference (Python LangGraph) and OpenLLMetry outputs.
3. Reuse ingest pipeline after mapping.
Done when: fixture conversions match expected native spans; an OpenInference demo script (documented in `examples/python-otel/README.md`) shows traces in DB.

### P2-T08 Outcomes API and late linking
Steps:
1. `POST /v1/outcomes` storing events; worker applies to traces by trace_id or external_task_id; marks cpst_daily dirty.
2. Re-run inferred outcome only when no explicit outcome.
Done when: late success event changes CPST rollup for that day.

### P2-T09 File upload import
Steps:
1. Signed upload URL route, complete route, `import-file` job streaming JSONL from S3 through same pipeline.
Done when: 200 MB file imports without memory blowup (streaming), progress visible in DB.

### P2-T10 TypeScript SDK
Read: API_DESIGN.md section 7.
Steps:
1. `packages/sdk-ts`: init, batch exporter with timer, buffer cap, retry with backoff, never throws.
2. `wrapOpenAI`, `wrapAnthropic` (non-streaming and streaming), capturing usage including cache tokens and tool calls.
3. `task()` with AsyncLocalStorage context, `task.tool()`, `task.end()`, `outcome()`.
4. Client-side redaction with built-in patterns.
5. `examples/wasteful-agent-ts`: small agent with a deliberate loop, unused tools and uncached prefix, using SDK.
Done when: example agent run produces findings for D1, D3, D7 end to end.

Milestone M2 reached.

---

## Phase 3: Product UI (weeks 5 to 7)

Read for all tasks: PRODUCT_REQUIREMENTS.md FR-REP, FR-FND; load the frontend-design guidance before UI work. Design direction: dense, calm, data-first, dark and light themes, dollars in large type.

### P3-T01 App shell and navigation
Sidebar: Overview, Waste Report, Findings, Traces, Replay Lab, Settings. Project switcher. Empty states that point to onboarding.

### P3-T02 Onboarding wizard
Steps: choose method (SDK, OTLP, upload, CLI), show key, copy-paste snippets per method, live "waiting for first span" indicator (poll), mark success signal step.
Done when: new user reaches first trace with guidance only.

### P3-T03 Overview (CPST)
Headline CPST, spend, success rate, avoidable spend estimate, CPST trend chart by day, breakdown table by task type and model. Outcome source badge (inferred vs explicit).

### P3-T04 Waste Report
Top findings ranked by monthly savings, total avoidable spend, export Markdown and PDF (server-side render with `@react-pdf/renderer` or HTML to PDF).

### P3-T05 Findings list and detail
Filters, status workflow, impact math panel, fix recipe panel, evidence list linking to trace viewer with highlighted spans, explanation (after P3-T07).

### P3-T06 Trace viewer (minimal)
Waterfall of spans, per-span tokens and cost, payload preview (text only), highlighted evidence spans, input token growth chart for D5.

### P3-T07 Finding explanations
Worker `explain` job: small model, cached by fingerprint, delimiter-wrapped data, sanitized Markdown output. Uses LeanLoop's own provider key from env, capped monthly spend.

### P3-T08 Settings
Project settings (payload mode, redaction rules, mutating tools, detector toggles), API keys, provider credentials (BYOK, encrypted), members and roles, plan and usage.

Milestone M3: design partner sees a Waste Report on their data.

---

## Phase 4: Replay Lab and patches (weeks 7 to 9)

### P4-T01 Credential encryption
`packages/core/src/crypto.ts`: envelope encryption AES-256-GCM, DEK per row, KEK from env. Tests including tamper detection.

### P4-T02 Provider adapters
`packages/replay/src/providers/{openai,anthropic}.ts` implementing `complete()`, mapping stored request format to provider request, returning output, usage, latency. Mock server tests.

### P4-T03 Fix recipe transforms
`applyRecipe(originalRequest, recipe)` for swap_model, trim_tool_result, prune_tool_defs, cap_output_tokens, enable_prompt_cache (adds cache_control breakpoints for Anthropic). Pure functions with tests.

### P4-T04 Sampler, judge, verdict
Stratified sampler; deterministic checks; pairwise judge with randomized position and enum output; verdict per FR-RPL-05; budget guard with pre-estimate.

### P4-T05 Replay worker and UI
`replay` queue with per-workspace concurrency 3. UI: create experiment from finding (prefilled recipe), live progress, verdict card (pass/fail, cost delta, latency delta, win/tie/loss), pair viewer side by side, human override.

### P4-T06 Patch export
`packages/analysis/src/patches/*`: templates per recipe for TS and Python (OpenAI, Anthropic SDK usage, LangGraph config). Markdown bundle with finding summary, replay verdict, code.

Milestone M4.

---

## Phase 5: Hardening and private beta (weeks 9 to 10)

- P5-T01 Tenant isolation test suite across every repository and route.
- P5-T02 Security pass: CSP, headers, log redaction check, gitleaks, dependency audit, SSRF guard utility.
- P5-T03 Load test ingest with k6 (target NFR-01), fix hot spots.
- P5-T04 Retention jobs and project deletion purge (DB + S3).
- P5-T05 Docs site (Next.js route group `/docs` or Mintlify): quickstart, SDK, OTLP, CLI, detectors, privacy.
- P5-T06 Onboard 5 design partners, weekly feedback log in `docs/feedback/`.

---

## Phase 6: Launch (weeks 10 to 14)

- P6-T01 Stripe Billing: plans, meters for spans, customer portal, webhooks, plan limits from DB.
- P6-T02 Publish `leanloop` CLI and `@leanloop/sdk` to npm with provenance.
- P6-T03 Landing page: CPST message, CLI one-liner, sample Waste Report, pricing.
- P6-T04 "State of Agent Waste" report from public datasets and opted-in partner aggregates.
- P6-T05 Launch: Show HN, X thread, AI Engineer communities.

---

## Phase 7 onward

See DEVELOPMENT_ROADMAP.md. Create a new task list section here when Phase 7 starts, after reviewing partner feedback.

---

## Definition of done (every task)

1. Code typed strictly, no `any` without a comment.
2. Tests added or updated; `pnpm test` green.
3. `pnpm lint && pnpm typecheck` green.
4. Tenant scoping respected (no direct table access outside `packages/db`).
5. No secrets or payload content in logs.
6. Docs updated when behavior or schema changed (DATABASE_DESIGN, API_DESIGN, DECISIONS).
7. Commit message references task id and requirement ids.
