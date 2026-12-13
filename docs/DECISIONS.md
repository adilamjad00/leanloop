# Decisions Log

Format: ID, date, decision, status, reasoning, alternatives. Status values: Accepted, Proposed (needs founder approval), Superseded.

Founder: review every "Proposed" item. Change status to Accepted or write your alternative. Claude Code treats Proposed items as the default until changed.

| ID | Date | Decision | Status |
|---|---|---|---|
| D-001 | 2026-12-11 | LeanLoop, with leanloop7.vercel.app as the current public domain | Accepted |
| D-002 | 2026-11-07 | Core metric is Cost per Successful Task (CPST) | Accepted |
| D-003 | 2026-11-07 | No gateway or proxy in MVP; ingest existing traces | Proposed |
| D-004 | 2026-11-07 | Deterministic detectors, LLMs only for explanation and judging | Accepted |
| D-005 | 2026-12-11 | Private Replay preview with operator credentials and deterministic comparisons | Accepted |
| D-006 | 2026-11-07 | Postgres only (partitioned), ClickHouse deferred | Proposed |
| D-007 | 2026-11-07 | Tenant isolation in app layer first, Postgres RLS in Phase 9 | Proposed |
| D-008 | 2026-12-11 | Vercel web, Railway API, worker, PostgreSQL and Redis | Accepted |
| D-009 | 2026-11-07 | Separate Fastify API for ingest, Next.js for dashboard | Proposed |
| D-010 | 2026-11-07 | Pricing tiers Free / Pro $49 / Team $399 / Scale + savings share | Proposed |
| D-011 | 2026-12-11 | MIT for the published CLI, SDK, and core packages | Accepted |
| D-012 | 2026-11-07 | Better Auth for authentication and organizations | Proposed |
| D-013 | 2026-11-07 | TypeScript SDK in MVP, Python SDK Phase 7 (OTLP covers Python earlier) | Proposed |
| D-014 | 2026-11-07 | Default payload mode `truncated` | Proposed |
| D-015 | 2026-11-07 | Intelligent request router removed from scope; per-step downgrade via replay instead | Proposed |
| D-016 | 2026-12-09 | Billing runs on Polar, not Stripe | Accepted |
| D-017 | 2026-12-09 | Early-adopter plan: $15 per month for the first 30 customers | Accepted |

## Details

### D-001 Name and public URL
The founder confirmed LeanLoop and [leanloop7.vercel.app](https://leanloop7.vercel.app). Publish under the `@leanloop` npm scope, with `leanloop` as the installed command.

### D-003 No gateway in MVP
Reason: gateway market consolidated (Portkey, Helicone, LiteLLM, Vercel AI Gateway); TensorZero shut down after leading with a gateway. Asking teams to reroute production traffic slows adoption. Trace ingest keeps setup under 10 minutes. Revisit when Guard runtime needs enforcement beyond the SDK.

### D-005 Private Replay preview
For launch, an approved workspace can use an operator-managed provider key with exact text or JSON equivalence. Customer-managed credentials and model-based judging are deferred. This keeps the launch focused on trace capture, evidence, and cost.

### D-008 Hosting
Keep the dashboard on Vercel. Run the two long-lived processes alongside dedicated staging PostgreSQL and Redis services on Railway. Verify a protected Vercel Preview before changing production configuration.

### D-006 Postgres only
Reason: one database for a solo founder; partitioning plus payloads in object storage handles tens of millions of spans per month. Migration trigger defined in TECHNICAL_ARCHITECTURE section 9.

### D-009 Separate API service
Reason: ingest needs predictable latency and horizontal scale independent of dashboard rendering. Fastify outperforms Next.js route handlers for this load. The dashboard keeps server actions for simplicity.

### D-010 Pricing
Reason: Pro anchored near Portkey Production ($49) and below Braintrust Pro (about $249). Team price targets startups with $10k+ monthly LLM spend, where 5% savings covers it. Savings share tested with 3 Scale prospects before publishing.

### D-011 Public packages
The `@leanloop/cli`, `@leanloop/sdk`, and `@leanloop/core` archives carry package-level MIT licenses. The [npm publishing guide](NPM_PUBLISH_GUIDE.md) describes the release order and provenance checks.

### D-016 Polar billing
Reason: Polar handles merchant of record tax, checkout, and the customer portal with one access token and no webhook signature plumbing beyond the standard-webhooks headers. The founder requested a switch away from Stripe. The billing tables now store Polar ids (`polar_customer_id`, `polar_subscription_id`, `polar_product_id`, `polar_order_id`). Plan product ids are set per environment with `POLAR_PRODUCT_*`.

### D-017 Early-adopter pricing
Reason: the first 30 customers pay $15 per month to reward early trust and to reach the first revenue target fast. After 30 active early subscriptions, checkout returns `409` and buyers choose Starter at $29. Professional stays $99. Enterprise stays sales-led. The limit is enforced in `POST /v1/billing/subscription` against `EARLY_ADOPTER_SEAT_LIMIT`.

### D-015 Router out of scope
Reason: Not Diamond ($0.05 per 1M routed tokens) and Martian cover request-level routing and integrate with any gateway. LeanLoop's value is agent-structure waste across steps, plus proof. Partner with routers later.

## Open questions for founder

1. Solo build or co-founder search before seed?
2. Primary launch channel: X build-in-public, HN, or LinkedIn?
3. First vertical for case studies: customer support agents, coding agents, or research agents?
