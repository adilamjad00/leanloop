# LeanLoop: Product Dossier

> LeanLoop is the confirmed product name. The current public URL is [leanloop7.vercel.app](https://leanloop7.vercel.app).
> Status: v1.0, 2026-11-07. Source of truth for product direction. Every other doc in /docs derives from this file.

---

## 1. One-line pitch

LeanLoop finds and removes waste in AI agents, and proves each fix kept quality, so teams pay less per successful task.

## 2. The problem, in numbers

Facts (verified, with sources in MARKET_RESEARCH.md):

- Anthropic's public S-1 (filed 2026-10-26) shows about 80% of H1 2026 revenue was consumption based, quarterly revenue moved from $376M (Q1 2025) to about $11.6B (Q2 2026), and net revenue retention sat near 900% as of 2026-09-30. Model vendors earn more when agents run longer.
- The same filing states Claude Opus 5.5 cut customer cost per task by about 40% versus Opus 5. Analysts note lower unit prices get absorbed by new workloads, so total bills keep rising.
- Practitioner audits published in 2026 report agent spend split roughly as: 35% repeated system prompt, 20% repeated tool definitions, 25% growing trajectory history, 10% useful worker reasoning (aipromptshub.co, vendor-reported, unverified).
- Published case studies report 50% to 80% savings from routing, caching and step limits (multiple vendor blogs, unverified).

Assumption (to validate in Phase 0 interviews): most teams running agents in production do not know their cost per successful task, and none of their current tools tell them which specific fix to ship.

## 3. Why the obvious product fails

The market for "LLM gateway + observability dashboard" consolidated in 2026:

| Company | 2026 event |
|---|---|
| Langfuse | Acquired by ClickHouse (Jan 2026) |
| Helicone | Acquired by Mintlify, product in maintenance mode (Mar 2026) |
| Galileo | Acquired by Cisco/Splunk (closed May 2026) |
| Portkey | Acquired by Palo Alto Networks (closed 2026-05-29) |
| TensorZero | Wound down, repo archived 2026-06-12, returned capital |
| Braintrust | Raised $80M Series B at $800M (Feb 2026) |

TensorZero is the closest existing match to the original idea. It unified gateway, observability, optimization, evaluation and experimentation, raised $7.3M, reached 11k+ GitHub stars, launched an "Autopilot" for automated optimization, and still shut down. Lesson: building a full replacement stack that asks teams to route all traffic through a new gateway is a hard sell, even with strong engineering.

Conclusion: do not build another gateway, another trace viewer, or another eval dashboard. Those are commodities owned by funded or acquired players.

## 4. The wedge

LeanLoop sits on top of the tools teams already use.

1. Ingest: read existing traces through OpenTelemetry (OTLP, GenAI and OpenInference conventions), Langfuse export, LangSmith export, or the LeanLoop SDK. No gateway migration.
2. Diagnose: deterministic detectors find specific, named waste patterns (loops, redundant tool calls, uncached repeated prefixes, oversized models for simple steps, context bloat, retry storms, unused tool schemas).
3. Price: every finding carries a dollar figure per month and a cost per successful task delta.
4. Prove: the Replay Lab re-runs the affected steps with the proposed fix on the customer's own provider keys and grades the output against the original. A fix ships with a quality verdict, not a guess.
5. Apply: output a patch (config diff, prompt diff, or a pull request via GitHub App) the developer merges. LeanLoop never silently rewrites production traffic in the MVP.
6. Guard (Phase 8): an optional thin SDK runtime adds budget circuit breakers, loop kill switches and per-step model policies learned from proven fixes.

Positioning statement: "Langfuse shows you traces. Braintrust grades your outputs. LeanLoop tells you which three changes cut your agent bill by 40%, and proves quality held."

## 5. Core metric

Cost per Successful Task (CPST) = total spend for a task type in a window / number of tasks marked successful in the window.

A task is successful when one of these signals is true, in priority order:
1. Explicit SDK signal: `task.end({ success: true })`.
2. Customer feedback or outcome event linked to the trace (thumbs up, ticket resolved, PR merged).
3. Customer-defined rule (eval rule on final output).
4. Fallback: trace completed without error and without a hit on any failure detector. Marked "inferred" in the UI.

Every dashboard, finding and report uses CPST as the headline number. Cost per token appears only as a secondary metric.

## 6. Target customer

Primary ICP (MVP):
- AI-native startups and scale-ups, 5 to 200 engineers.
- At least one agent in production (support agent, research agent, coding agent, data pipeline agent).
- LLM API spend between $3k and $200k per month.
- Already tracing with OpenTelemetry, Langfuse, LangSmith, or nothing.
- Buyer: CTO or head of AI engineering. User: AI engineer owning the agent.

Secondary ICP (Phase 9+): platform and FinOps teams at larger companies with many internal agents and chargeback needs.

Not a target in MVP: hobby developers with under $200 per month spend (free tier only), companies needing on-prem from day one.

## 7. Product modules (refined from the original six)

| Original idea | Verdict | What we build |
|---|---|---|
| AI Cost Intelligence | Keep, but narrow | CPST dashboard by task type, agent, step and model. No generic token charts beyond what is needed. |
| Intelligent Model Router | Defer, reshape | Not a request-level router (Not Diamond, Martian, OpenRouter own this). Instead: per-step model downgrade recommendations proven by replay. Runtime step policies in Phase 8. |
| Agent Optimizer | Core | Detector engine for loops, redundant calls, trajectory bloat, retry storms. |
| Token & Context Optimizer | Core | Detectors for uncached repeated prefixes, unused tool schemas, oversized tool results, duplicate retrieval chunks. Fix recipes for prompt caching and truncation. |
| Quality Evaluation | Core, scoped | Replay Lab: paired comparison original vs optimized on sampled real spans. Not a general eval platform. |
| AI Recommendations | Core | Findings feed with dollar impact, evidence, fix recipe, replay verdict, and one-click patch or PR. |

## 8. MVP in one paragraph

A developer connects traces (OTLP endpoint or SDK in under 10 minutes), marks task success, and within one hour sees a Waste Report: CPST per agent, top findings ranked by monthly dollar impact, each with evidence spans. For the top findings, the developer runs Replay Lab on 20 to 100 sampled spans using their own provider key, gets a quality verdict, and exports a patch or opens a pull request. A CLI (`leanloop audit`) runs the same analysis offline against a JSONL trace file, which also serves as the top-of-funnel free tool.

## 9. Business model (summary, detail in BUSINESS_MODEL.md)

- Free: CLI audit, 50k spans per month hosted, 1 project, 7-day retention.
- Pro: $49 per month, 1M spans, 3 projects, Replay Lab (BYOK), 30-day retention.
- Team: $399 per month, 10M spans, SSO via Google/GitHub orgs, GitHub PR patches, Slack alerts, 90-day retention.
- Scale: usage plus optional savings share (15% of verified monthly savings, capped), annual contract.
- Enterprise and self-hosted: custom, Phase 9.

All prices are assumptions. Validate with 15 design partners before publishing (DECISIONS.md, D-010).

## 10. Moat over time

1. Waste pattern library: each detector tuned on real traces across customers (aggregated, anonymized statistics only, opt-in).
2. Proven-fix dataset: which fix types held quality for which task types and models. Feeds a recommendation model in Phase 9.
3. Workflow position: PRs and CI checks ("LeanLoop budget check failed: CPST +23%") put LeanLoop inside the developer loop, not in a dashboard nobody opens.
4. Neutrality: no model vendor and no gateway vendor wants to cut its own customers' spend. LeanLoop does.

## 11. Startup path

| Stage | Goal | Signal to move on |
|---|---|---|
| Phase 0, weeks 0 to 2 | 15 discovery calls, 5 design partners | 3 partners share real traces |
| MVP, weeks 2 to 10 | Waste Report + Replay Lab + CLI | 1 partner ships a fix with verified savings over $1k/month |
| Launch, weeks 10 to 14 | Public free CLI, Show HN, content on CPST | 300 CLI audits, 20 paid workspaces |
| Seed readiness | $10k to $20k MRR, 3 case studies with dollar savings | Raise pre-seed or seed, or keep bootstrapping |

## 12. Biggest risks

1. Model vendors ship native cost advice (Anthropic and OpenAI consoles). Mitigation: cross-vendor, task-level, PR-based workflow vendors will not build.
2. Customers fear sending traces with sensitive data. Mitigation: redaction at SDK, hash-only mode, self-host path, BYOK replay.
3. Savings claims prove hard to verify. Mitigation: before/after CPST on matched task cohorts, published methodology.
4. Solo founder bandwidth. Mitigation: narrow MVP, CLI first, no gateway, no ClickHouse until needed.
5. Success signal missing in most traces. Mitigation: four-level success fallback, nudges in onboarding.

## 13. Document map

| File | Purpose |
|---|---|
| PRODUCT_VISION.md | Mission, principles, long-term picture |
| PRODUCT_REQUIREMENTS.md | Functional and non-functional requirements with IDs |
| MARKET_RESEARCH.md | Verified market facts with sources |
| COMPETITIVE_ANALYSIS.md | Competitor matrix, gaps, positioning |
| BUSINESS_MODEL.md | Pricing, ICP, GTM, unit economics |
| MVP_SCOPE.md | In and out of MVP, acceptance criteria |
| TECHNICAL_ARCHITECTURE.md | System design, repo layout, stack |
| DATABASE_DESIGN.md | Schema, indexes, retention |
| API_DESIGN.md | Public and internal APIs |
| DETECTORS_SPEC.md | Exact logic for every waste detector |
| SECURITY_AND_PRIVACY.md | Threat model, data handling |
| DEVELOPMENT_ROADMAP.md | Phases and milestones |
| IMPLEMENTATION_PLAN.md | Step-by-step build tasks for Claude Code |
| DECISIONS.md | Decision log, open items for founder approval |
