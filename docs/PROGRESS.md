# LeanLoop progress

Updated 2026-12-13. This file tracks launch decisions, verification, and remaining work. The [implementation plan](IMPLEMENTATION_PLAN.md) records the original milestones.

### December 13 release checks

- Vercel lists commit `9462e0a` as ready in production. The public landing page, docs, CLI docs, and sign-in page returned HTTP 200. An anonymous dashboard request redirected to sign-in.
- The bundled CLI audited 50,500 spans across 500 synthetic traces in 3.29 seconds and reported five findings with savings estimates. This meets the local CLI performance target in the MVP scope. The registry installation remains a separate release check.
- The first database test run failed because PostgreSQL refused the connection on port 5432. Use a migrated database for the release CI and staging isolation checks.
- The local npm CLI returned `ENEEDAUTH`. The publishing workflow still needs an authorized npm release account.

### Remaining checklist

- [ ] Authorize a Railway staging project. Provision dedicated PostgreSQL and Redis and deploy the API and worker. Migrate staging and connect a protected Vercel Preview. Add isolated object storage before testing file import or retention in staging.
- [ ] Sign in on the hosted Preview in a browser and verify a trace sent to the staging API appears after the staging worker processes it. Repeat with a second workspace to verify isolation.
- [ ] Run release CI from a clean checkout of the deployment branch and confirm the build, tests, typecheck, and lint jobs pass.
- [ ] Confirm whether launch requires the product plan's final-output, regex, JSON Schema, or webhook rule formats. The locally verified rule format matches literal text in span names.
- [ ] Validate the deployed landing page in a browser, including navigation, pricing, docs, sign-in, CLI demo, and light/dark themes.
- [ ] Provision the private pilot on the intended deployment. Recruit five design partners, obtain consent and three real trace samples, review a finding with the pilot team, and maintain the weekly feedback log.
- [ ] Before expanding the private Replay preview, run one approved, budgeted real-provider comparison. Verify output requirements, actual costs, and the exported patch. Customer-provided keys and model judging are post-launch work.
- [ ] Verify Polar sandbox checkout, signed webhooks, plan updates, usage persistence and limits, early-adopter seat cap, order history, and customer portal.
- [ ] Claim or authorize the `@leanloop` npm organization, publish core, SDK, and CLI with provenance, and test the registry versions in a clean directory.
- [ ] Publish a telemetry report with consented samples, a documented sampling method, and cited data. Finish monitoring, rollback rehearsal, and launch communications.

### Manual production tasks

**Authorize release accounts**

1. Sign in to Railway and create or grant access to a LeanLoop staging project. Confirm the hosting plan and spending limit before enabling paid usage.
2. Create or gain publishing access to the `@leanloop` organization on npm and enable 2FA. Follow the [npm publishing guide](NPM_PUBLISH_GUIDE.md) to authorize the release workflow.

The local Railway CLI and npm CLI both require account authorization before remote provisioning or publishing can continue.

**Deploy and verify staging**

1. In Railway, create or grant access to dedicated staging PostgreSQL and Redis resources plus two long-running services for the API and worker.
2. Identify the staging Git revision. Provision the two services, set their environment variables, and deploy a branch-specific Vercel Preview. The [staging deployment and trace guide](../DEPLOYMENT_GUIDE.md#connect-a-staging-preview-and-verify-a-trace) has the settings, commands, and smoke test.
3. Once the trace appears in the hosted dashboard, repeat the access checks with a second workspace. For release acceptance, also check pricing, docs, primary CTAs, the CLI demo, and both themes on the deployed origin.

**Run the private pilot and live Replay**

1. Recruit five willing teams and obtain permission before ingesting traces. Agree on redaction, storage and who can access each workspace. Collect three real samples.
2. Privately deliver a one-time code to the pilot member. Ask them to send a trace from their intended workspace. Review one finding together and record actionable feedback.
3. For the private Replay preview, configure the same `REPLAY_WORKSPACE_ID` on the dashboard, API, and worker. Set the operator's provider credential on the worker. When the budget and prompt are approved, compare actual costs and output requirements and verify the exported patch.

**Verify Polar sandbox**

1. Create the four plan products in Polar sandbox. Configure `POLAR_ENVIRONMENT=sandbox`, `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, and the four `POLAR_PRODUCT_*` IDs on the staging API.
2. Register the public staging `/v1/billing/webhook` endpoint in Polar. Start a checkout as a workspace owner and finish it with sandbox payment details.
3. Verify Polar accepted the signed webhook and the app updated the subscription. Check plan limits, usage, the early-adopter seat cap, order history, and the customer portal using test workspaces. Keep sandbox and production credentials separate.

**Publish and launch**

1. Confirm npm ownership, release versions, and publishing permissions. The release workflow packs and tests the artifacts before publication.
2. Publish core, SDK, then CLI using the [npm publishing guide](NPM_PUBLISH_GUIDE.md). From a clean directory, install the public packages and run the CLI audit and SDK example.
3. Prepare the telemetry report using consented data. Document sample selection, time range and denominators. Cite the supporting data and remove identifying details.
4. Set up alerts for API errors, queue failures, database health, and webhook failures. Rehearse restoring a previous deployment and recovering the database before changing DNS or announcing the release.
5. After staging checks pass, repeat the deployment and smoke checks in production. Schedule and execute the approved launch communications.
