# LeanLoop progress — remaining work

Last updated: 2026-12-09

This file lists **only work that is not done or not yet verified**. Completed work is removed from this file; task definitions are in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md). Do not add completed items here.

## Blocking decisions (founder)

- D-001 final name and domain (blocks npm/domain publication).
- D-005 BYOK replays (blocks live replay verification).
- D-008 hosting target for the API and worker (blocks production deploy checks).
- D-011 license for the open-source CLI/SDK (blocks publication).

## Phase 0 — Customer validation

- [ ] Record evidence of 15 customer interviews.
- [ ] Confirm 5 design partners.
- [ ] Collect 3 real (non-synthetic) trace samples.

## Phase 2 — Hosted pipeline

- [ ] Verify file-upload import end to end, including a large streaming import and visible progress. Blocked: no registry access for the MinIO images.
- [ ] Verify the outcomes API: a late success event must change the CPST rollup for that day.
- [ ] Re-run the hosted pipeline acceptance (ingest → worker → finding → dashboard) on a brand-new database.

## Phase 3 — Dashboard

- [ ] Verify the onboarding wizard with live data (new user reaches first trace using guidance only).

## Phase 4 — Replay Lab

- [ ] Verify replays with live provider credentials. The last live OpenAI attempt returned HTTP 429 and saved no pair.
- [ ] Verify exported patches against live-provider replay results.
- [ ] Set a judge model key and run one pairwise judged replay.

## Phase 5 — Hardening and private beta

- [ ] Verify retention/purge against the pilot object bucket. Blocked: object storage is disabled locally.
- [ ] Onboard 5 design partners and keep the weekly feedback log in `docs/feedback/`.
- [ ] Provision the designated pilot workspace and member on their private deployment, then repeat the access checks there.
- [ ] Ingest a run from the pilot team and review the finding with them.

## Phase 6 — Launch

- [ ] Verify Polar billing end to end with sandbox keys: checkout, webhook signature check, early-adopter seat cap, plan limits, usage persistence, customer portal, order history. Code and unit tests are done; needs `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, the four `POLAR_PRODUCT_*` ids, and a public webhook URL.
- [ ] Set the production environment variables on Vercel (`DATABASE_URL`, `REPLAY_API_URL`, `BETTER_AUTH_SECRET`, `API_KEY_PEPPER`) and test the deployed dashboard at https://leanloop-web.vercel.app with a real database. The build and the landing pages are live; the dashboard still has no database.
- [ ] Publish `leanloop`, `@leanloop/sdk`, and `@leanloop/core` to npm with provenance; confirm the published packages install and run. Needs `NPM_TOKEN`, the final package name/domain (D-001), and a license file (D-011).
- [ ] Verify the landing page in a browser on the deployed origin: every CTA, pricing link, CLI demo, docs link, and dark/light theme.
- [ ] Publish a customer-telemetry edition of the "State of Agent Waste" report with a documented sampling method and cited data. Needs Phase 0 partners.
- [ ] Complete production launch checks: monitoring/alerts, rollback runbook, launch-channel execution.

## Phases 7–9 — Later

- [ ] Delivery and acceptance remain unverified. Add task breakdowns before starting.

## Environment constraints affecting verification

- The Docker registry in this environment denies pulls for `minio/minio` and `minio/mc`. S3 uploads, presigned URLs, and object-backed retention stay disabled until a registry or an external bucket is available.
- Live replay needs valid provider credentials; the last recorded attempt was rate-limited (HTTP 429). A judge model key is also needed for pairwise quality scoring.
- npm publication needs registry credentials and 2FA. Polar needs an access token, a webhook secret, and product ids.
- The local shell exports `PORT=0`. Start dev servers with `PORT=3000` and `PORT=3001` (see RUN_LOCALLY.md) or they bind to a random port.
