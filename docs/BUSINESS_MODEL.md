# Business Model

All prices below are [ASSUMPTION] until validated with design partners (DECISIONS.md D-010).

## 1. Who pays

| Persona | Role | Trigger to buy | Budget owner |
|---|---|---|---|
| Ravi, AI engineer | Owns the agent | Bill spike, CTO asks "why $40k this month" | No |
| Sara, CTO at 30-person AI startup | Gross margin, runway | LLM COGS over 30% of revenue | Yes |
| Platform lead at mid-market SaaS | Many teams shipping agents | Need chargeback, budgets, guardrails | Yes |
| Agency owner | Builds agents for clients | Client asks for cost report | Yes |

## 2. Plans

| Plan | Price | Spans/mo | Projects | Retention | Key features |
|---|---|---|---|---|---|
| Free | $0 | 50k | 1 | 7 days | CLI audit (unlimited, local), Waste Report, top 5 findings |
| Pro | $49/mo | 1M | 3 | 30 days | All findings, Replay Lab (BYOK, 500 replays/mo), patch export |
| Team | $399/mo | 10M | Unlimited | 90 days | GitHub App PRs, CI budget check, Slack alerts, 10 seats, org SSO (Google/GitHub) |
| Scale | From $1,500/mo + optional savings share | 100M+ | Unlimited | 1 year | Guard runtime policies, SAML SSO, audit log, priority support, savings share 15% of verified monthly savings (12-month cap) |
| Enterprise / Self-hosted | Custom | Custom | Custom | Custom | VPC or on-prem, DPA, SLA |

Overage: $5 per additional 1M spans on Pro and Team.

Replays use the customer's provider key (BYOK). LeanLoop never resells tokens in MVP, so gross margin stays high and neutrality stays intact.

## 3. Why savings share

- Aligns price with the product promise.
- Easy CFO approval: "costs nothing unless it saves money".
- Risk: measurement disputes. Mitigation: published CPST methodology, matched cohorts, 30-day baseline before fix, customer approves each verified saving in-app.

## 4. Unit economics (targets)

| Item | Target |
|---|---|
| Hosting cost per 1M spans stored 30 days | Under $0.80 (Postgres partitioned, compressed payloads in object storage) |
| LLM cost per Waste Report (explanations only) | Under $0.20, uses small model |
| Gross margin | Over 80% |
| CAC (founder-led, content) | Under $300 for Pro, under $3k for Team |
| Payback | Under 6 months |

## 5. Go-to-market

1. Free CLI as wedge: `npx @leanloop/cli audit traces.jsonl` prints top waste with dollar estimates. Open source (MIT) detectors.
2. Content: "State of Agent Waste" report from public benchmarks and anonymized partner data. Weekly teardown posts ("We audited an open-source coding agent: 41% of tokens were repeated tool schemas").
3. Community: Show HN, r/LocalLLaMA, AI Engineer community, LangChain and Langfuse Discords, X.
4. Integrations as distribution: Langfuse and LangSmith importers, listings in their integration pages.
5. Migration offers: "Helicone users: import your history, get a free Waste Report."
6. Design partner program: 5 to 10 teams, free Team plan for 6 months in exchange for weekly feedback and a case study.

## 6. Revenue milestones

| Month | MRR target | Composition |
|---|---|---|
| 3 | $1k | 10 Pro, 1 Team |
| 6 | $8k | 50 Pro, 8 Team, 1 Scale |
| 12 | $40k | 200 Pro, 40 Team, 6 Scale |

## 7. Validation questions for interviews

1. What did you spend on LLM APIs last month, and for which agents?
2. Do you know cost per successful task for any agent today?
3. Last time the bill surprised you, what did you do?
4. Would you share traces if PII is redacted at the SDK?
5. What proof would you need before shipping a cheaper model on a step?
6. Would you pay $X per month, or a share of verified savings? Which feels safer?
