# Database Design

PostgreSQL 16. Drizzle ORM schemas in `packages/db/src/schema/*.ts`. Partitioned tables created with raw SQL migrations. All ids are UUIDv7 (time ordered) unless external.

Conventions: `snake_case`, `created_at` and `updated_at` timestamptz default now(), soft delete only where stated, money as `numeric(14,6)` USD.

## 1. Auth and tenancy

Better Auth owns `user`, `session`, `account`, `verification`, `organization`, `member`, `invitation`. LeanLoop maps `organization` to workspace.

### workspaces (extension of organization)
| column | type | notes |
|---|---|---|
| id | uuid pk | equals organization.id |
| plan | text | free, pro, team, scale, enterprise |
| span_quota_monthly | bigint | from plan |
| polar_customer_id | text null | |
| created_at | timestamptz | |

### projects
| column | type | notes |
|---|---|---|
| id | uuid pk | |
| workspace_id | uuid fk | index |
| name | text | |
| slug | text | unique (workspace_id, slug) |
| payload_mode | text | full, truncated, hash_only (default truncated) |
| idle_window_sec | int | default 60 |
| redaction_rules | jsonb | [{type:'regex', pattern, replace}, {type:'path', path}] |
| mutating_tools | text[] | excluded from D2 |
| detector_config | jsonb | per detector overrides, enabled flags |
| created_at, updated_at | timestamptz | |

### api_keys
| column | type | notes |
|---|---|---|
| id | uuid pk | |
| workspace_id, project_id | uuid | |
| name | text | |
| prefix | text | first 12 chars, for display |
| key_hash | text | sha256(key + server pepper), unique |
| scopes | text[] | ingest, read |
| last_used_at | timestamptz null | |
| revoked_at | timestamptz null | |

### provider_credentials
| column | type | notes |
|---|---|---|
| id | uuid pk | |
| workspace_id, project_id | uuid | |
| provider | text | openai, anthropic, google, openrouter |
| ciphertext | bytea | AES-256-GCM with per-row DEK |
| dek_encrypted | bytea | DEK wrapped by KEK (env or KMS) |
| last4 | text | display only |
| created_by | uuid | |

## 2. Telemetry

### traces
| column | type | notes |
|---|---|---|
| id | uuid pk | internal |
| workspace_id, project_id | uuid | |
| trace_id | text | external id; unique (project_id, trace_id) |
| task_type | text null | |
| external_task_id | text null | index (project_id, external_task_id) |
| agent_name | text null | |
| first_seen_at, last_seen_at | timestamptz | |
| assembled_at | timestamptz null | partial index where null |
| span_count | int | |
| total_cost_usd | numeric(14,6) | |
| input_tokens, output_tokens, cache_read_tokens, cache_write_tokens | bigint | |
| duration_ms | int | |
| models | text[] | |
| outcome | text | success, failure, unknown |
| outcome_source | text null | sdk, event, rule, inferred |
| outcome_score | real null | |
| has_error | bool | |
| environment | text | default production |
| release | text null | app version tag |

Indexes: (project_id, first_seen_at desc), (project_id, task_type, first_seen_at), partial (assembled_at) where assembled_at is null.

### spans (partitioned by range on start_time, daily partitions)
| column | type | notes |
|---|---|---|
| project_id | uuid | |
| workspace_id | uuid | |
| trace_id | text | |
| span_id | text | |
| parent_span_id | text null | |
| kind | text | llm, tool, retrieval, agent, chain, embedding, custom |
| name | text | |
| start_time | timestamptz | partition key |
| end_time | timestamptz | |
| status | text | ok, error |
| error_class | text null | |
| provider | text null | |
| model | text null | normalized |
| input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, reasoning_tokens | int null | |
| cost_usd | numeric(14,6) null | |
| cost_source | text | reported, computed, unknown |
| input_hash, output_hash | text null | |
| message_hashes | text[] null | |
| tool_defs_hash | text null | |
| tool_defs | jsonb null | [{name, tokens}] |
| tool_calls | jsonb null | [{name, argsHash}] |
| tool_args_hash | text null | |
| result_tokens | int null | |
| payload_ref | text null | object storage key |
| payload_preview | text null | first 500 chars, null in hash_only |
| attributes | jsonb | filtered attributes, max 8 KB |

Primary key: (project_id, start_time, trace_id, span_id). Unique constraint for idempotency enforced via `ON CONFLICT DO NOTHING` on (project_id, trace_id, span_id, start_time).
Indexes per partition: (project_id, trace_id), (project_id, name, start_time).
Retention: drop partitions older than max plan retention (365 days); per-workspace retention enforced by a nightly delete job on traces plus payload objects.

### outcome_events
| column | type | notes |
|---|---|---|
| id | uuid pk | |
| project_id | uuid | |
| trace_id | text null | |
| external_task_id | text null | |
| outcome | text | |
| score | real null | |
| reason | text null | |
| received_at | timestamptz | |
| applied_at | timestamptz null | |

### outcome_rules (P1)
| column | type | notes |
|---|---|---|
| id | uuid pk | |
| project_id | uuid | |
| task_type | text null | |
| rule | jsonb | {type: contains/regex/json_schema/webhook, ...} |
| outcome_on_match | text | |

## 3. Analysis

### detector_hits (partitioned monthly by created_at)
| column | type | notes |
|---|---|---|
| id | uuid | |
| project_id | uuid | |
| trace_id | text | |
| detector_id | text | D1_LOOP etc |
| detector_version | int | |
| fingerprint | text | |
| severity | text | |
| wasted_cost_usd | numeric(14,6) | |
| wasted_tokens | bigint | |
| evidence_span_ids | text[] | |
| details | jsonb | |
| fix_recipe | jsonb | |
| task_type | text null | |
| created_at | timestamptz | |

Index: (project_id, detector_id, fingerprint, created_at).

### findings
| column | type | notes |
|---|---|---|
| id | uuid pk | |
| workspace_id, project_id | uuid | |
| detector_id | text | |
| fingerprint | text | unique (project_id, detector_id, fingerprint) |
| title | text | generated from template |
| status | text | open, accepted, dismissed, fixed, verified |
| dismiss_reason | text null | |
| occurrences_30d | int | |
| affected_task_types | text[] | |
| wasted_cost_7d_usd | numeric | |
| est_monthly_savings_usd | numeric | |
| cpst_delta_usd | numeric null | |
| confidence | text | low, medium, high |
| impact_method | text | human-readable formula |
| fix_recipe | jsonb | |
| sample_trace_ids | text[] | max 20 |
| explanation_md | text null | LLM-written |
| first_seen_at, last_seen_at | timestamptz | |
| fixed_at, verified_at | timestamptz null | |
| verified_savings_usd | numeric null | |

### cpst_daily
| column | type | notes |
|---|---|---|
| project_id | uuid | |
| day | date | |
| task_type | text | '' for all |
| model | text | '' for all |
| traces | int | |
| successes | int | |
| failures | int | |
| unknown | int | |
| total_cost_usd | numeric | |
| success_cost_usd | numeric | |
| cpst_usd | numeric null | total_cost / successes |
| dirty | bool | |

PK (project_id, day, task_type, model).

## 4. Replay

### replay_experiments
| column | type | notes |
|---|---|---|
| id | uuid pk | |
| workspace_id, project_id | uuid | |
| finding_id | uuid null | |
| fix_recipe | jsonb | |
| sample_size | int | |
| judge_model | text | |
| non_inferiority_margin | real | default 0.10 |
| budget_usd | numeric | default 5 |
| status | text | queued, running, completed, failed, aborted_budget |
| verdict | text null | pass, fail, inconclusive |
| original_cost_usd, candidate_cost_usd, judge_cost_usd | numeric | |
| win, tie, loss, deterministic_fail | int | |
| latency_delta_ms_p50 | int | |
| created_by | uuid | |
| started_at, completed_at | timestamptz | |

### replay_pairs
| column | type | notes |
|---|---|---|
| id | uuid pk | |
| experiment_id | uuid | |
| trace_id, span_id | text | |
| original_output_ref, candidate_output_ref | text | object storage |
| original_cost_usd, candidate_cost_usd | numeric | |
| deterministic_result | text | pass, fail, na |
| judge_result | text | original, candidate, tie, error |
| judge_reason | text | |
| human_override | text null | |

## 5. Platform

### alerts (P1), alert_rules (P1), audit_log (Phase 9), usage_counters
`usage_counters`: (workspace_id, month, spans_ingested, replays_run), updated via Redis INCR flushed every minute.

### billing_plan
Plan catalog keyed by the internal plan id (`early`, `starter`, `professional`, `enterprise`).

| column | type | notes |
| --- | --- | --- |
| id | text PK | plan id, not the Polar product id |
| name, description | text | display copy |
| price_usd | numeric(10,2) | monthly or annual list price |
| billing_period | text | `monthly`, `annual` |
| spans_included | integer | monthly span quota |
| cost_per_extra_span | numeric(10,6) null | overage price |
| max_team_members | integer null | seat limit |
| features | jsonb | limits and flags shown in the UI |
| polar_product_id | text unique | resolved from `POLAR_PRODUCT_*` |
| polar_meter_id | text null | reserved for usage-based billing |
| active | text | `true` by default |

Rows are upserted when a Polar subscription is synchronized, so a fresh
database needs no manual seed before checkout.

### billing_subscription
One current subscription per workspace, keyed by the Polar subscription id.

| column | type | notes |
| --- | --- | --- |
| id | uuid PK | |
| workspace_id | uuid FK workspace | cascade delete |
| polar_customer_id | text unique | |
| polar_subscription_id | text unique | |
| plan_id | text FK billing_plan.id | |
| status | text | `active`, `trialing`, `past_due`, `canceled`, `incomplete_expired` |
| current_period_start, current_period_end | timestamp null | |
| cancel_at_period_end | text | `"true"` / `"false"` |
| trial_ends_at | timestamp null | |
| spans_used_this_month | integer | legacy mirror; authoritative usage is `billing_usage` |

### billing_usage
Metered spans per workspace per month.

| column | type | notes |
| --- | --- | --- |
| id | uuid PK | |
| workspace_id | uuid FK workspace | cascade delete |
| month | text | `YYYY-MM` |
| spans_ingested | integer | incremented on accepted ingest |
| cost_usd | numeric(14,6) | reserved |
| recorded_at | timestamp | |

There is no unique `(workspace_id, month)` constraint. `incrementBillingUsage`
updates matching rows and inserts when none exist; reads sum all rows so
concurrent first writes cannot lose usage.

### billing_invoice
Polar orders mirrored for the billing page.

| column | type | notes |
| --- | --- | --- |
| id | uuid PK | |
| workspace_id | uuid FK workspace | cascade delete |
| polar_order_id | text unique | upsert target |
| amount_usd | numeric(14,2) | |
| status | text | `draft`, `open`, `paid`, `void`, `uncollectible` |
| paid_at, due_date_at | timestamp null | |
| pdf_url | text null | hosted invoice or PDF |
| metadata | jsonb null | event type and itemization |

## 6. Migration rules

- Drizzle migrations for regular tables. Raw SQL migration files for partitions and partition maintenance functions.
- A repeatable job creates partitions 7 days ahead and drops expired ones.
- Never edit an applied migration. Add a new one.
