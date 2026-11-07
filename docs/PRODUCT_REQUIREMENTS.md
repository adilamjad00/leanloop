# Product Requirements

IDs are stable. Reference them in commits and PRs (example: `feat(ingest): FR-ING-02 OTLP HTTP endpoint`).
Priority: P0 = MVP must, P1 = MVP should, P2 = post-MVP.

## 1. Glossary

| Term | Meaning |
|---|---|
| Workspace | Billing and tenancy unit (organization) |
| Project | One application or agent codebase inside a workspace |
| Trace | One end-to-end execution of a task |
| Span | One operation inside a trace: LLM call, tool call, retrieval, agent step, custom |
| Task type | A named class of task (`support.reply`, `research.report`). Grouping key for CPST |
| Task outcome | success, failure, or unknown, plus the source of the signal |
| Finding | One detected waste instance cluster with evidence, impact and fix recipe |
| Fix recipe | Structured description of a change (enable caching, swap model on step X, trim tool result) |
| Replay | Re-running sampled LLM spans with a fix applied and grading output vs original |
| CPST | Cost per successful task |

## 2. Functional requirements

### Accounts and tenancy
- FR-ACC-01 (P0) Sign up with email magic link, GitHub OAuth, Google OAuth.
- FR-ACC-02 (P0) Create workspace, invite members by email, roles: owner, admin, member, viewer.
- FR-ACC-03 (P0) Create projects. Each project gets ingest API keys (prefix `ll_live_`, shown once, stored hashed).
- FR-ACC-04 (P1) Store provider API keys (OpenAI, Anthropic, Google, OpenRouter) per project for replays, envelope encrypted.

### Ingestion
- FR-ING-01 (P0) Native ingest API: batch of spans in LeanLoop JSON schema, gzip, up to 5 MB per request.
- FR-ING-02 (P0) OTLP/HTTP endpoint (protobuf and JSON) accepting OpenTelemetry GenAI semantic conventions and OpenInference attributes. Map to internal span model.
- FR-ING-03 (P0) File upload: JSONL (native schema or OTLP JSON) up to 200 MB via signed upload URL.
- FR-ING-04 (P1) Langfuse importer: pull traces via Langfuse public API with user-provided keys, date range.
- FR-ING-05 (P2) LangSmith importer.
- FR-ING-06 (P0) Ingest is idempotent on (project_id, trace_id, span_id).
- FR-ING-07 (P0) Cost calculation per span from a versioned model price table when cost is absent. Record `cost_source`: reported or computed.
- FR-ING-08 (P0) Server-side redaction rules per project (regex and key paths) applied before payload storage.
- FR-ING-09 (P0) Payload mode per project: `full`, `truncated` (first 2k chars per message), `hash_only` (hashes and token counts, no text).

### Task outcomes
- FR-OUT-01 (P0) SDK and API to mark trace outcome: `success`, `failure`, with optional score and reason.
- FR-OUT-02 (P0) Outcome events can arrive late (up to 30 days) and link by trace_id or external_task_id.
- FR-OUT-03 (P1) Outcome rules: project-level rules evaluated on final output (contains, regex, JSON schema valid, custom webhook).
- FR-OUT-04 (P0) Inferred outcome fallback per PRODUCT_DOSSIER section 5, labeled `inferred`.

### Analysis
- FR-ANA-01 (P0) Trace assembly job: after a trace goes idle for 60 seconds (configurable), build trace summary (cost, tokens, steps, duration, models, tools).
- FR-ANA-02 (P0) Detector engine runs all enabled detectors on completed traces. See DETECTORS_SPEC.md.
- FR-ANA-03 (P0) Finding aggregation: group detector hits by (project, detector, fingerprint) into one Finding with occurrence count, affected task types, sample evidence (up to 20 traces).
- FR-ANA-04 (P0) Impact estimate per finding: projected monthly USD savings, CPST delta, confidence (low, medium, high), method string.
- FR-ANA-05 (P0) CPST metrics per project, task type, agent name, model, day.
- FR-ANA-06 (P1) LLM-written explanation per finding (small model, cached by fingerprint), never used for detection.

### Waste Report
- FR-REP-01 (P0) Waste Report page: headline CPST, total spend, estimated avoidable spend, top findings ranked by monthly savings.
- FR-REP-02 (P0) Export report as Markdown and PDF.
- FR-REP-03 (P1) Shareable read-only link with expiry.

### Findings
- FR-FND-01 (P0) Findings list with filters (status, detector, task type, impact).
- FR-FND-02 (P0) Finding detail: description, evidence spans with diff view, impact math, fix recipe, replay history.
- FR-FND-03 (P0) Status workflow: open, accepted, dismissed (reason), fixed, verified.
- FR-FND-04 (P1) Fix verification: after status `fixed`, compare CPST for matching task cohort 7 days before vs after; mark `verified` when savings confirmed with statistical check.

### Replay Lab
- FR-RPL-01 (P0) Create replay experiment from a finding with a fix recipe applicable to LLM spans: model swap, context trim, tool schema pruning, max token cap.
- FR-RPL-02 (P0) Sample N spans (default 30, max 200) stratified by task type.
- FR-RPL-03 (P0) Execute replays with project BYOK key through provider adapters, concurrency limited, budget cap per experiment (default $5).
- FR-RPL-04 (P0) Grading: deterministic checks (JSON validity, tool call name equality, exact match where applicable) plus LLM judge pairwise comparison (original vs candidate, position randomized). Judge model configurable.
- FR-RPL-05 (P0) Verdict: pass when non-inferior at configured margin (default: candidate wins or ties in at least 90% of pairs, and zero deterministic regressions on structured outputs). Show cost delta and latency delta.
- FR-RPL-06 (P1) Human review mode: show pairs side by side, accept or reject overrides judge.

### Fix delivery
- FR-FIX-01 (P0) Generate patch artifact per fix recipe: config snippet, prompt diff, code snippet for TS and Python SDK.
- FR-FIX-02 (P2) GitHub App: open PR in linked repo with the patch and finding summary.
- FR-FIX-03 (P2) CI check: `leanloop check` compares CPST budget per task type on a test trace run, fails build on regression.

### CLI
- FR-CLI-01 (P0) `leanloop audit <file>`: offline run of detectors on JSONL, prints ranked findings and estimated savings, exits 0. No network unless `--upload`.
- FR-CLI-02 (P0) `leanloop login`, `leanloop push <file>` to upload.
- FR-CLI-03 (P2) `leanloop check --budget`.

### SDK (TypeScript in MVP)
- FR-SDK-01 (P0) `init({ apiKey, project, redact, payloadMode })`.
- FR-SDK-02 (P0) Wrappers for OpenAI and Anthropic clients that record LLM spans with tokens, cache tokens, model, latency, tool calls.
- FR-SDK-03 (P0) `task(name, fn)` helper creating a root span with task type, plus `task.end({ success })`.
- FR-SDK-04 (P0) `toolSpan(name, args, fn)` helper.
- FR-SDK-05 (P0) Async batched export, never blocks or throws into user code, drop on overflow with counter.
- FR-SDK-06 (P1) OpenTelemetry exporter mode: emit OTLP to LeanLoop or any collector.

### Alerts
- FR-ALR-01 (P1) Email and Slack webhook alerts on: CPST spike over threshold, new high-impact finding, runaway trace (cost over cap).

### Billing
- FR-BIL-01 (P1) Stripe subscriptions for Pro and Team, span metering, usage page.
- FR-BIL-02 (P0) Hard plan limits enforced at ingest with 429 and clear error body.

## 3. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-01 | Ingest p95 latency under 150 ms per batch at 1k spans/s per instance |
| NFR-02 | Ingest durability: accepted batch never lost (write to Redis stream before 202, or direct DB write) |
| NFR-03 | Time from trace end to findings visible: under 5 minutes p95 |
| NFR-04 | Strict tenant isolation: every query scoped by workspace_id, enforced in data access layer and tested |
| NFR-05 | SDK overhead under 1 ms per span on hot path, under 5 MB memory buffer default |
| NFR-06 | Availability target 99.5% (MVP) |
| NFR-07 | All secrets encrypted at rest with envelope encryption |
| NFR-08 | Accessibility: WCAG 2.1 AA for web app |
| NFR-09 | Detectors deterministic and unit tested with fixtures, coverage over 90% for packages/detectors |
| NFR-10 | Every public API versioned under `/v1` |
