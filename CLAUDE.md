# CLAUDE.md

Instructions for Claude Code working in this repository. Read this file fully at the start of every session.

## What this project is

LeanLoop finds waste in AI agents (loops, redundant tool calls, uncached prompts, oversized models, context bloat), prices it in dollars per month, proves fixes with replays, and exports patches. Core metric: Cost per Successful Task (CPST).

Product source of truth: `docs/PRODUCT_DOSSIER.md`. Build order: `docs/IMPLEMENTATION_PLAN.md`.

## Session workflow

1. Read `docs/IMPLEMENTATION_PLAN.md` and find the first task not marked done in `docs/PROGRESS.md` (create the file if missing, one line per task: `P1-T01 done 2026-11-08 <short note>`).
2. Read the docs listed in that task's "Read" line.
3. State a short plan (files to create or change, tests to add) before writing code.
4. Implement. Write tests alongside code.
5. Run `pnpm lint && pnpm typecheck && pnpm test` (scope with `--filter` when faster). Fix failures before stopping.
6. Update `docs/PROGRESS.md`, and update any doc whose described behavior changed.
7. Suggest the commit message: `<TASK-ID>: <summary> (<requirement ids>)`.

Do one task per session unless told otherwise. Stop and ask when a task needs a decision marked "Proposed" in `docs/DECISIONS.md` to change.

## Doc index

| Need | File |
|---|---|
| Why and for whom | docs/PRODUCT_DOSSIER.md, docs/PRODUCT_VISION.md |
| What to build (requirement ids) | docs/PRODUCT_REQUIREMENTS.md |
| What is in and out of MVP | docs/MVP_SCOPE.md |
| Detector logic | docs/DETECTORS_SPEC.md |
| System design, repo layout | docs/TECHNICAL_ARCHITECTURE.md |
| Tables and indexes | docs/DATABASE_DESIGN.md |
| Endpoints, SDK, CLI | docs/API_DESIGN.md |
| Security rules | docs/SECURITY_AND_PRIVACY.md |
| Task list | docs/IMPLEMENTATION_PLAN.md |
| Decisions | docs/DECISIONS.md |

## Stack

pnpm + Turborepo monorepo. TypeScript strict everywhere. Next.js App Router + Tailwind + shadcn/ui (`apps/web`). Fastify 5 (`apps/api`). BullMQ workers (`apps/worker`). PostgreSQL 16 via Drizzle (`packages/db`). Redis 7. S3-compatible storage (MinIO locally). Zod for every boundary. Vitest, Playwright, fast-check. Biome for lint and format. pino logging.

## Commands

```
docker compose -f infra/docker-compose.yml up -d   # postgres, redis, minio, mailpit
pnpm install
pnpm db:migrate
pnpm dev            # all apps
pnpm test           # all tests
pnpm lint && pnpm typecheck
pnpm --filter @leanloop/detectors test
pnpm --filter leanloop exec leanloop audit ../../examples/traces/wasteful-agent.jsonl
```

## Architecture rules (do not break)

1. `packages/detectors` and `packages/analysis` are pure: no database, network, filesystem, env, or Date.now() inside detection logic (pass time in). The CLI and the hosted pipeline share them.
2. Apps never import Drizzle tables directly. Use tenant-scoped repositories from `@leanloop/db` created with `{ workspaceId }`. Every query filters by workspace_id.
3. Validate every external input with Zod schemas from `@leanloop/core`. No unvalidated `req.body`.
4. Never log secrets or customer payload content. pino redact paths are configured; do not bypass them.
5. Provider keys are decrypted only inside the replay worker, never returned by any API, never sent to the browser.
6. Render customer payloads as plain text in the UI. No `dangerouslySetInnerHTML` for payload content.
7. LLMs never decide whether waste exists. Detectors decide. LLMs only explain findings and judge replays.
8. The SDK never throws into user code and never blocks the user's request path.
9. No new runtime service, database, or queue technology without a new entry in `docs/DECISIONS.md`.
10. Money: `numeric` in Postgres, integer micro-dollars or decimal strings in code paths that sum many values; never accumulate floats across thousands of spans without rounding at the boundary.

## Code style

- Named exports. No default exports except Next.js pages and layouts.
- Small files, one responsibility. Functions over classes unless state is required (SDK client, adapters).
- Errors: typed error classes in `@leanloop/core/errors`, mapped to API error codes in one place.
- No `any`. If unavoidable, add `// biome-ignore` with a reason.
- Tests next to code: `foo.ts` and `foo.test.ts`. Fixtures in `__fixtures__`.
- Server components by default in `apps/web`. Client components only for interactivity.
- UI: data-first, dollars prominent, dark and light theme, accessible (labels, focus states, contrast).

## Testing expectations

- Detectors: positive and negative fixtures, golden snapshots, property test, coverage over 90%.
- Repositories: tenant isolation tests with two workspaces.
- API: `fastify.inject` tests for auth, validation, rate limits, happy path.
- E2E: Playwright for onboarding, findings, replay creation.

## When unsure

- Prefer the simplest option consistent with the docs.
- If docs conflict, `PRODUCT_DOSSIER.md` wins for product, `TECHNICAL_ARCHITECTURE.md` for engineering. Note the conflict in your reply.
- If a requirement looks wrong, implement the documented behavior and flag it, or ask before diverging.
