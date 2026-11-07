# Progress

One line per completed task: `<TASK-ID> done <YYYY-MM-DD> <note>`.

Planning docs v1.0 done 2026-11-07
P1-T01 done 2026-11-07 Monorepo scaffold with pnpm, Turborepo, TypeScript, Biome, 7 packages
P1-T02 done 2026-11-07 Local infrastructure (docker-compose.yml with postgres, redis, minio, mailpit; env.ts with Zod validation)
P1-T03 done 2026-11-07 Core types and schemas (trace types, ingest validation, hash utilities, token counting; 38 tests)
P1-T04 done 2026-11-07 Pricing table and cost engine (10 models, computeCost with cache/reasoning tokens, normalize; 34 tests)
P1-T05 done 2026-11-07 Trace assembly (assembleTrace, inferOutcome with 4-level fallback, dedup/sort/link validation; 19 tests)
P1-T06 done 2026-11-07 Detectors D1-D4 (D1_LOOP, D2_REDUNDANT, D3_UNCACHED_PREFIX, D4_OVERSIZED; 15 tests with property tests, >90% coverage)
P1-T07 done 2026-11-07 Detectors D5-D8 + registry (D5_TRAJECTORY, D6_OVERSIZED_TOOL, D7_UNUSED_TOOLS, D8_RETRY; registry.ts with runAll; 26 detector tests + 8 registry + 2 benchmark; 500-span <5.4ms)
P1-T08 done 2026-11-07 Aggregation and impact (aggregate.ts groups findings by detector/fingerprint, calculates savings/CPST delta, confidence levels; cpst.ts for CPST math; 37 tests covering low/medium/high confidence)
P1-T09 done 2026-11-07 Example traces (generate.ts: synthetic trace generator with controllable waste; wasteful-agent.jsonl: 100 traces (~4MB, 10k spans) with 30% loops, 25% uncached prefix, 20% unused tools, 15% retry storms; clean-agent.jsonl: identical traces with zero waste; README documenting generator params)
P1-T10 done 2026-11-07 CLI audit (audit.ts: stream JSONL, assemble/run detectors/aggregate, output table/json/md; commander integration; supports --format and --limit; tested on wasteful and clean traces)
P2-T01 done 2026-11-07 Database schema and migrations (drizzle schemas: auth, projects, telemetry, analysis, replay, platform; client with pooling; tenant-scoped repositories; seed script; tests for isolation)
P2-T02 done 2026-11-07 Auth in web (Next.js app with Better Auth Drizzle adapter, magic link and OAuth, workspace switcher, auth middleware, protected routes)
P2-T03 done 2026-11-07 Projects and API keys (Server actions for CRUD operations, Zod validation, API key generation with one-time display, settings UI for management)
P2-T04 done 2026-11-07 Fastify API skeleton (Fastify 5 with helmet/CORS, auth plugin with API key validation, Redis rate limiting, error handler, health check, ingest and OTLP endpoints stubs)
P2-T05 done 2026-11-07 Native ingest endpoint (full span validation, redaction engine, S3 payload storage with Brotli compression, cost computation, usage counters, 202 Accepted with job ID; tests for routing and service logic)
P2-T06 done 2026-11-07 Worker infrastructure (BullMQ queues with 5 processors: ingest-batch inserts spans/traces, assemble links graph and infers outcome, detect runs 8 detectors, aggregate rolls up findings by fingerprint, rollup computes CPST daily; graceful shutdown and error handling)
P2-T07 done 2026-11-07 OTLP endpoint (mapping service converts OpenTelemetry JSON to native spans, /v1/otlp/v1/traces accepts resourceSpans with attributes and status, returns 202)
P2-T08 done 2026-11-07 Outcomes API (POST /v1/outcomes for late binding success/failure, validates with Zod, enqueues re-analysis, GET/POST outcome rules)
P2-T09 done 2026-11-07 File upload/batch import (Signed upload URLs, S3 streaming, JSONL line-by-line processing, import-file worker with progress tracking, memory-efficient large file handling)
P2-T10 done 2026-11-07 TypeScript SDK (LeanLoopClient with batch exporter, redaction, OpenAI wrapper, never throws into user code, graceful network error handling)
P3-T01 done 2026-11-07 Dashboard app shell and navigation (DashboardLayout component with sidebar, responsive menu, workspace switcher; 5 main routes: Overview, Findings, Traces, Report, Settings)
P3-T02 done 2026-11-07 Onboarding wizard (4-step flow: method selection, code examples, verification, completion; supports SDK/OTLP/file upload)
P3-T03 done 2026-11-07 Overview with CPST metrics (OverviewMetrics component with headline cards, 30-day trend chart, breakdown table by task type, top waste issues preview)
P3-T04 done 2026-11-07 Waste Report (Executive summary, findings by category, implementation roadmap with 3 phases, industry benchmarks, export placeholders for PDF/Markdown)
P3-T05 done 2026-11-07 Findings list and filters (Findings page with severity/status filters, finding cards showing occurrences/savings/confidence, clickable links to detail view)
P3-T06 done 2026-11-07 Trace viewer (Traces listing page with table/pagination; trace detail with waterfall timeline, span expansion, token summary, model breakdown)
P3-T07 done 2026-11-07 LLM-powered finding explanations (Worker processor that generates explanations using Claude; integrated into worker pipeline with concurrency 5)
P3-T08 done 2026-11-07 Settings UI (Project settings, API key management, provider configuration, team member management with role-based access)
