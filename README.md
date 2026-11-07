# LeanLoop

Find the waste in your AI agents. Prove the fix. Pay less per successful task.

LeanLoop reads the traces you already collect (OpenTelemetry, SDK, JSONL), detects named waste patterns, prices each one in dollars per month, verifies fixes by replaying real spans on your own provider keys, and exports patches.

## Status

Pre-MVP. Planning docs complete. Build follows `docs/IMPLEMENTATION_PLAN.md`.

## Start here

1. `docs/PRODUCT_DOSSIER.md`: the full product in one file.
2. `docs/DECISIONS.md`: review and approve "Proposed" decisions.
3. `CLAUDE.md`: how Claude Code works in this repo.
4. `docs/IMPLEMENTATION_PLAN.md`: begin at P1-T01.

## Repo layout (target)

```
apps/web        Next.js dashboard
apps/api        Fastify ingest and public API
apps/worker     BullMQ processing
packages/*      core, db, detectors, analysis, replay, sdk-ts, cli
examples/       wasteful agent and sample traces
infra/          docker compose and Dockerfiles
docs/           source of truth
```

## Quick start (after Phase 1)

```
docker compose -f infra/docker-compose.yml up -d
pnpm install
pnpm db:migrate
pnpm dev
```
