# Technical Architecture

## 1. Goals

- One repo, one language (TypeScript) for product code. Python only for the Python SDK.
- Three deployables: web, api, worker. No other services in MVP.
- Postgres as the only database. Redis for queues and rate limits. S3-compatible storage for payloads.
- Every boundary validated with Zod schemas shared from `packages/core`.

## 2. System diagram

```
            +------------------+        +-----------------+
 SDK / OTLP |  apps/api        |  jobs  |  apps/worker    |
 CLI push ->|  Fastify         |------->|  BullMQ workers |
            |  /v1/ingest      | Redis  |  - ingest-batch |
            |  /v1/otlp/traces |        |  - assemble     |
            |  /v1/outcomes    |        |  - detect       |
            |  /v1/* public    |        |  - aggregate    |
            +--------+---------+        |  - replay       |
                     |                  |  - explain      |
                     v                  |  - rollup       |
            +------------------+        +--------+--------+
            |  PostgreSQL 16   |<-----------------+
            |  (partitioned)   |                  |
            +--------+---------+                  v
                     ^                  +-----------------+
                     |                  | Object storage  |
            +--------+---------+        | (R2 / S3/MinIO) |
 Browser -> |  apps/web        |        | payload blobs   |
            |  Next.js App     |        +-----------------+
            |  Router, RSC,    |
            |  server actions  |----> Provider APIs (replay, BYOK)
            +------------------+
```

## 3. Stack

| Concern | Choice | Reason |
|---|---|---|
| Monorepo | pnpm workspaces + Turborepo | Fast, simple, shared packages |
| Language | TypeScript 5.x strict | Founder preference, shared types |
| Web | Next.js (App Router), React, Tailwind CSS, shadcn/ui, TanStack Query (client islands), Recharts | Founder stack, fast UI |
| API | Fastify 5 + `fastify-type-provider-zod` | Faster than Next route handlers for high-volume ingest, independent scaling |
| Auth | Better Auth (organization plugin, magic link, GitHub, Google) | Self-hosted, Postgres-backed, orgs and roles built in |
| ORM | Drizzle ORM + drizzle-kit migrations | Typed SQL, raw SQL escape hatch for partitions and COPY |
| DB | PostgreSQL 16 | One database, partitioning, JSONB, strong ecosystem |
| Bulk insert | `pg-copy-streams` for span batches | 10x faster than INSERT for batches |
| Queue | BullMQ on Redis 7 | Retries, rate limits, repeatable jobs |
| Object storage | S3 API (Cloudflare R2 in prod, MinIO local) | Cheap payload storage, keeps Postgres small |
| OTLP decode | `@opentelemetry/otlp-transformer` protobuf types | Correct OTLP parsing |
| Validation | Zod | Shared runtime schemas |
| Testing | Vitest, Playwright (e2e), fast-check | Fast, TS native |
| Lint/format | Biome | Single fast tool |
| Logging | pino | Structured JSON logs |
| Errors/APM | Sentry + OpenTelemetry for our own services | Dogfooding traces |
| Billing (P1) | Stripe Billing with meters | Standard |
| Email | Resend | Magic links, alerts |
| Python SDK (Phase 7) | Python 3.10+, httpx, uv | Modern packaging |

## 4. Repository layout

```
leanloop/
  CLAUDE.md
  README.md
  docs/
  apps/
    web/            Next.js dashboard
    api/            Fastify ingest + public API
    worker/         BullMQ processors
  packages/
    core/           Zod schemas, types, pricing table, constants, errors
    db/             Drizzle schema, migrations, tenant-scoped repositories
    detectors/      D1..D8 pure functions + fixtures
    analysis/       trace assembly, aggregation, impact, CPST math
    replay/         provider adapters, sampler, judge, verdict
    sdk-ts/         @leanloop/sdk published package
    cli/            leanloop CLI (uses detectors + analysis offline)
    ui/             shared React components (optional, start inside web)
    config/         tsconfig, biome presets
  sdks/
    python/         Phase 7
  examples/
    wasteful-agent-ts/   demo agent producing known waste
    traces/              sample JSONL files
  infra/
    docker-compose.yml   postgres, redis, minio, mailpit
    Dockerfile.api
    Dockerfile.worker
    Dockerfile.web
```

Rule: `packages/detectors` and `packages/analysis` import nothing with side effects (no db, no network). This keeps the CLI and the hosted pipeline on identical logic.

## 5. Data flow

1. Ingest: API authenticates the project key (hash lookup, cached in Redis 60 s), validates batch, applies redaction and payload mode, writes large payloads to object storage (key `p/{project}/{yyyy}/{mm}/{dd}/{traceId}/{spanId}.json.gz`), enqueues `ingest-batch` with span rows, returns 202 with accepted count.
2. `ingest-batch` worker: COPY rows into `spans` partition, upserts `traces` (first_seen, last_seen), sets Redis key `trace:idle:{traceId}` with TTL 60 s.
3. Idle sweeper (repeatable job every 15 s): finds traces with `last_seen < now() - idle_window` and `assembled_at is null`, enqueues `assemble`.
4. `assemble`: loads spans, builds `TraceGraph`, computes totals, task type, outcome (including inferred), writes `traces` summary, enqueues `detect`.
5. `detect`: runs enabled detectors, writes `detector_hits`, enqueues `aggregate` (debounced per project, every 60 s).
6. `aggregate`: upserts `findings`, recomputes impact and confidence, enqueues `explain` for new findings.
7. `rollup` (every 5 min): updates `cpst_daily` per project, task type, model.
8. `replay`: runs experiments, writes `replay_runs`, `replay_pairs`, updates finding confidence.

Late outcome events update `traces.outcome` and mark affected day rollups dirty.

## 6. Multi-tenancy

- Every tenant table has `workspace_id` and, where relevant, `project_id`.
- `packages/db` exposes only tenant-scoped repository functions: `repo(ctx).findings.list(...)` where `ctx` contains `workspaceId`. Direct table access from apps is lint-banned (Biome restricted imports).
- Postgres Row Level Security enabled as a second layer in Phase 9 (DECISIONS D-007).
- Integration tests create two workspaces and assert cross-tenant access fails for every repository method.

## 7. Replay engine

- Provider adapters: `openai`, `anthropic` (MVP), `google`, `openrouter` (Phase 7). Interface: `complete(request, key): { output, usage, latencyMs }`.
- Sampler: stratified by task type and outcome, excludes spans where payload mode is `hash_only` (replay not available; UI explains why).
- Applies `FixRecipe` transform to the stored original request: swap model, trim tool result messages, drop unused tool defs, set max tokens.
- Judge: pairwise prompt, position randomized, returns `A`, `B`, or `tie` plus short reason. Default judge model: a mid-tier model on the customer key, configurable.
- Deterministic checks first: JSON parse, schema match, tool call names equal, numeric answer equal.
- Budget guard: estimate cost before run; abort when spend hits cap.
- Keys decrypted in worker memory only, never logged.

## 8. Pricing table

`packages/core/src/pricing/models.json`, versioned, fields: `id`, `aliases`, `provider`, `tier` (`premium`, `standard`, `economy`), `input`, `output`, `cacheRead`, `cacheWrite` (USD per 1M tokens), `downgradeTo`, `effectiveFrom`. Updated by a script and reviewed in PRs. Cost computation uses the entry effective at span start time. Unknown models: cost null, `cost_source = 'unknown'`, finding confidence capped at low.

## 9. Scaling path

| Trigger | Action |
|---|---|
| Over 50M spans/month total | Move `spans` to ClickHouse (keep Postgres for metadata), dual-write for 2 weeks |
| Ingest over 5k spans/s | Horizontal scale api, switch enqueue to Redis Streams consumer groups |
| Replay volume high | Separate replay worker pool and queue concurrency per workspace |

## 10. Environments

- local: docker compose (postgres:16, redis:7, minio, mailpit), `pnpm dev` runs all apps.
- staging: auto-deploy from `main`.
- production: tagged releases.

Recommended hosting (DECISIONS D-008, pending founder approval): web on Vercel, api and worker as containers on Fly.io or Railway, Postgres on Neon or managed RDS, Redis on Railway or Upstash (BullMQ compatible plan), R2 for objects.

## 11. Observability of LeanLoop itself

- OpenTelemetry tracing in api and worker exported to our own LeanLoop project (dogfooding) and Sentry.
- Queue dashboards via Bull Board behind admin auth.
- Key metrics: ingest rate, queue lag, assemble lag, detector runtime, replay spend.
