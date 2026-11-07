# Competitive Analysis

Research date: 2026-11-07. Pricing and status change often. Re-verify before any public comparison page.

## 1. Closest match to the original idea

TensorZero. An open-source stack unifying LLM gateway, observability, optimization, evaluation and experimentation, with "Autopilot" for automated optimization. Raised $7.3M seed (FirstMark, Bessemer). Wound down in June 2026; repo archived read-only on 2026-06-12, Apache 2.0, about 11.6k stars. CEO stated the team spent less than half the round and returned the rest.

What to take from TensorZero:
- Validated: developers want a feedback loop from production traces to optimization.
- Failed approach: requiring adoption of a new gateway plus new config model as the entry point. High switching cost, low urgency.
- Opportunity: their former users need a maintained optimization loop. LeanLoop ingests traces from what teams already run.

## 2. Competitor matrix

| Product | Core job | Status Nov 2026 | Pricing (public) | Cost features | Gap LeanLoop fills |
|---|---|---|---|---|---|
| LiteLLM (BerriAI) | OSS gateway, 100+ providers, spend tracking, budgets | Independent, active, moving hot path to Rust | OSS free (MIT); Enterprise from about $250/mo to about $30k/yr (TrueFoundry estimate) | Per key/team spend, budgets | No task-level analysis, no waste detection, no quality proof |
| Portkey | Gateway, governance, observability | Part of Palo Alto Networks (Prisma AIRS) | Free dev tier; Production $49/mo for 100k logs then $9 per 100k | Cost logs, caching, fallbacks | Security-suite direction; not task outcome focused |
| Langfuse | OSS tracing, evals, prompt mgmt | Part of ClickHouse, OSS continues | Cloud tiers plus free self-host | Cost per trace | Shows data, does not prescribe or verify fixes |
| LangSmith | Tracing, evals for LangChain/LangGraph | Independent (LangChain) | Developer free 1 seat 5k traces; Plus $39/seat + trace overage | Trace cost | Framework-centric, seat plus trace pricing, no waste engine |
| Helicone | Proxy observability | Maintenance mode under Mintlify | Usage tiers | Cost dashboards, caching | No new features; users migrating |
| Braintrust | Evals, observability, AI-assisted scorers | $800M valuation, strong enterprise logos | Free; Pro about $249/mo; Enterprise | Cost per trace | Quality first, cost secondary; no waste diagnosis |
| Not Diamond | Learned model router | Active; integrates with any gateway | $0.05 per 1M tokens routed | Request-level routing | Routes requests, does not fix agent structure (loops, context) |
| Martian | Model router + gateway | Active | Not public | Request-level routing | Same as above |
| Opik (Comet) | OSS observability + Agent Optimizer (prompt optimization algorithms) | Active | OSS + cloud | Prompt optimization | Optimizes prompts for quality, not cost per task |
| FutureAGI | Evals, loop detection, self-improving runtime | Active | Not reviewed | Loop detection as eval | Eval-centric, not dollar-centric |
| Inference.net Catalyst / HALO | Trace analysis to harness fixes (RLM-based), distillation | Active, HALO is MIT | Hosted product | Harness improvement for success rate | Focus on success rate and training, not cost per task with replay proof |
| Arize AX / Phoenix | Agent observability and eval | Independent | Tiers | Cost tracking | Same as Langfuse class |

## 3. Pattern across competitors

1. Everyone records cost. Nobody prices waste per pattern and proves the fix.
2. Routers act per request. Agent waste lives across steps (loops, history growth, repeated tools).
3. Eval tools prove quality. They do not start from "where is the money going".
4. Optimization tools (Opik optimizer, HALO) target success rate, not CPST.

## 4. LeanLoop differentiation

| Dimension | LeanLoop | Typical competitor |
|---|---|---|
| Unit | Cost per successful task | Cost per request or trace |
| Entry | Read existing traces (OTLP, Langfuse, LangSmith, JSONL) | Install our gateway or SDK |
| Output | Ranked findings with $ per month | Charts |
| Proof | Replay Lab verdict on real spans, BYOK | None or separate eval project |
| Action | Patch file or GitHub PR | Manual |
| Neutrality | No model or gateway revenue | Gateway margin or vendor alignment |

## 5. Competitive threats and responses

| Threat | Likelihood | Response |
|---|---|---|
| Braintrust or Langfuse adds "cost insights" | High | Go deeper: detector library, replay proof, PR workflow, CPST as identity. Integrate with them as sources. |
| Model vendors add cost advisors | Medium | Cross-vendor view, per-step downgrade across vendors, neutrality. |
| Not Diamond adds agent-level routing | Medium | Partner: LeanLoop recommends, router executes. |
| Open-source clone of detectors | Medium | Open-source the CLI detectors on purpose (funnel). Monetize hosted replay, history, PRs, team features. |

## 6. Integration stance

Treat Langfuse, LangSmith, Braintrust, LiteLLM as data sources and partners. Build importers for each. Never position as "replace X".
