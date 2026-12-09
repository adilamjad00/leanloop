# API Design

Base URL: `https://api.leanloop.dev` (placeholder). All public routes under `/v1`. JSON unless stated. Zod schemas in `packages/core/src/schemas`.

## 1. Authentication

| Caller | Method |
|---|---|
| SDK, CLI ingest | `Authorization: Bearer ll_live_...` project API key, scope `ingest` |
| Public read API | Project key with scope `read` |
| Web app | Better Auth session cookie; web calls DB through server actions and tenant-scoped repositories, not through the public API |
| OTLP | Same bearer key, or header `x-leanloop-key` |

## 2. Errors

```json
{ "error": { "code": "quota_exceeded", "message": "Monthly span quota reached for plan free", "requestId": "req_..." } }
```
Codes: `invalid_request` 400, `unauthorized` 401, `forbidden` 403, `not_found` 404, `payload_too_large` 413, `quota_exceeded` 429, `rate_limited` 429 (with `Retry-After`), `internal` 500.

## 3. Ingest

### POST /v1/ingest/spans
Headers: `Content-Encoding: gzip` optional. Max 5 MB compressed, 5,000 spans per batch.

```json
{
  "sdk": { "name": "leanloop-ts", "version": "0.1.0" },
  "environment": "production",
  "release": "2026.11.07",
  "spans": [
    {
      "traceId": "tr_9f2...",
      "spanId": "sp_01",
      "parentSpanId": null,
      "kind": "agent",
      "name": "support-agent",
      "startTime": "2026-11-07T10:00:00.000Z",
      "endTime": "2026-11-07T10:00:42.120Z",
      "status": "ok",
      "taskType": "support.reply",
      "externalTaskId": "ticket_4412",
      "attributes": {}
    },
    {
      "traceId": "tr_9f2...",
      "spanId": "sp_02",
      "parentSpanId": "sp_01",
      "kind": "llm",
      "name": "plan-step",
      "startTime": "...", "endTime": "...",
      "status": "ok",
      "provider": "anthropic",
      "model": "claude-sonnet-4-6",
      "usage": { "inputTokens": 12400, "outputTokens": 310, "cacheReadTokens": 0, "cacheWriteTokens": 0, "reasoningTokens": 0 },
      "costUsd": null,
      "request": { "messages": [ { "role": "system", "content": "..." } ], "tools": [ { "name": "search", "schema": {} } ], "params": { "maxTokens": 4096, "temperature": 0 } },
      "response": { "content": "...", "toolCalls": [ { "name": "search", "arguments": { "q": "refund policy" } } ] }
    }
  ]
}
```
Response 202: `{ "accepted": 2, "rejected": 0, "errors": [] }`.

Server computes hashes, token counts for tool defs (tokenizer approximation), costs, and applies redaction and payload mode. Clients in `hash_only` mode may send hashes instead of content (`request.messageHashes`, `response.outputHash`).

### POST /v1/otlp/v1/traces
OTLP/HTTP, `application/x-protobuf` or `application/json`. Maps attributes:

| OTel / OpenInference attribute | LeanLoop field |
|---|---|
| `gen_ai.system`, `gen_ai.provider.name` | provider |
| `gen_ai.request.model`, `gen_ai.response.model`, `llm.model_name` | model |
| `gen_ai.usage.input_tokens`, `llm.token_count.prompt` | inputTokens |
| `gen_ai.usage.output_tokens`, `llm.token_count.completion` | outputTokens |
| `gen_ai.usage.cache_read_input_tokens` / provider equivalents | cacheReadTokens |
| `openinference.span.kind` (LLM, TOOL, RETRIEVER, AGENT, CHAIN, EMBEDDING) | kind |
| `gen_ai.operation.name` = `execute_tool`, `tool.name` | kind tool, name |
| `leanloop.task_type` | taskType |
| `leanloop.external_task_id` | externalTaskId |

Unmapped attributes kept in `attributes` (filtered to 8 KB). Mapping table lives in `packages/core/src/otel/mapping.ts` with fixtures from OpenInference and OpenLLMetry outputs.

### POST /v1/ingest/uploads
Request signed URL for JSONL file. Body `{ "filename": "traces.jsonl", "sizeBytes": 123 }`. Response `{ "uploadId", "url", "expiresAt" }`. Client PUTs file, then `POST /v1/ingest/uploads/{uploadId}/complete`. Worker job `import-file` processes it.

## 4. Outcomes

### POST /v1/outcomes
```json
{ "events": [ { "traceId": "tr_9f2...", "outcome": "success", "score": 1, "reason": "ticket resolved" },
              { "externalTaskId": "ticket_4412", "outcome": "failure" } ] }
```
Response 202.

## 5. Read API (scope `read`)

| Method | Path | Purpose |
|---|---|---|
| GET | /v1/projects/{projectId}/cpst?from&to&groupBy=task_type\|model\|day | CPST series |
| GET | /v1/projects/{projectId}/findings?status&detector&limit&cursor | Findings list |
| GET | /v1/findings/{findingId} | Finding detail |
| PATCH | /v1/findings/{findingId} | Update status `{status, dismissReason}` |
| GET | /v1/traces/{traceId}?projectId | Trace summary + spans (payload previews) |
| POST | /v1/replays | Create experiment `{findingId?, fixRecipe, sampleSize, judgeModel, budgetUsd}` |
| GET | /v1/replays/{id} | Experiment status and verdict |
| GET | /v1/replays/{id}/pairs?cursor | Pair results |
| GET | /v1/findings/{id}/patch?format=md\|ts\|py | Patch artifact |

Pagination: cursor based, `limit` max 100, response `{ data: [], nextCursor }`.

## 6. Rate limits

- Ingest: 50 requests/s per project key (burst 100), Redis token bucket.
- Read API: 10 requests/s per key.
- Replay creation: 10 per hour per project.

## 7. SDK API (TypeScript)

```ts
import { LeanLoop } from '@leanloop/sdk';
import Anthropic from '@anthropic-ai/sdk';

const ll = LeanLoop.init({
  apiKey: process.env.LEANLOOP_KEY!,
  environment: 'production',
  payloadMode: 'truncated',
  redact: [/\b\d{16}\b/g, { path: 'request.messages[*].content.email' }],
});

const anthropic = ll.wrapAnthropic(new Anthropic());

await ll.task('support.reply', { externalTaskId: ticket.id }, async (task) => {
  const plan = await anthropic.messages.create({ /* ... */ }, { spanName: 'plan-step' });
  const docs = await task.tool('search', { q }, () => search(q));
  // ...
  task.end({ success: resolved, reason: resolved ? 'resolved' : 'escalated' });
});

ll.outcome({ externalTaskId: ticket.id, outcome: 'success' }); // late signal
await ll.flush();
```

Rules: SDK never throws into user code. Export runs on a timer (1 s) or batch size (500). Buffer cap 5 MB, then drop oldest with counter in `ll.stats()`.

## 8. CLI

```
leanloop audit <file.jsonl> [--format table|json|md] [--detectors D1,D3] [--price-table path] [--upload]
leanloop login                     # device code flow, stores key in ~/.config/leanloop
leanloop push <file.jsonl> --project <slug>
leanloop check --budget leanloop.budget.json   # Phase 7
```

Audit output example:
```
LeanLoop audit: 48,211 spans, 3,904 traces, $1,284.20 spend, CPST $0.41 (inferred outcomes)
 #  Detector               Occurrences  Est. waste/mo  Fix
 1  D3 Uncached prefix          3,881     $612.40     Enable prompt cache on 'plan-step'
 2  D7 Unused tool defs         3,904     $211.08     Remove 9 unused tools from 'act-step'
 3  D1 Agent loop                 412     $140.77     Cap steps at 12 for 'support-agent'
```

## 9. Billing

All billing endpoints except the webhook require a signed-in workspace session
(`Authorization: Bearer <session-token>`). The webhook is authenticated by the
Polar signature instead.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/v1/billing/plans` | Public plan catalog (price, span quota, features). |
| GET | `/v1/billing/subscription` | Current plan, status, renewal date, usage. |
| POST | `/v1/billing/subscription` | Create a Polar checkout for `early`, `starter` or `professional`. Enterprise returns `400` (sales-led). `early` returns `409` when all 30 seats are taken. |
| GET | `/v1/billing/usage` | Metered spans for the current month and quota percentage. |
| POST | `/v1/billing/portal` | Create a Polar customer-portal session. `404` when the workspace has no Polar customer. |
| POST | `/v1/billing/cancel` | Schedule cancellation at period end; `immediate: true` cancels now. |
| GET | `/v1/billing/estimate` | Monthly bill estimate for a plan and projected span count. |
| POST | `/v1/billing/webhook` | Polar webhook. Verifies `webhook-id`, `webhook-timestamp` and `webhook-signature` against `POLAR_WEBHOOK_SECRET`; persists subscriptions and orders. |

Environment variables:

```
POLAR_ACCESS_TOKEN       # organization access token
POLAR_WEBHOOK_SECRET     # signing secret of the webhook endpoint
POLAR_ENVIRONMENT        # "sandbox" or "production"
POLAR_PRODUCT_EARLY
POLAR_PRODUCT_STARTER
POLAR_PRODUCT_PROFESSIONAL
POLAR_PRODUCT_ENTERPRISE
WEB_URL                  # checkout success and return origin
```

Span quota enforcement: ingest calls `assertSpanQuota` before accepting a batch.
A batch that would cross `workspace.span_quota_monthly` returns `429` with
`retry-after` set to the seconds until the next billing month. Accepted spans are
recorded in `billing_usage` keyed by `YYYY-MM`.
