# Security and Privacy

Customer traces contain prompts, outputs and tool results. Treat every payload as sensitive.

## 1. Data classes

| Class | Examples | Handling |
|---|---|---|
| Secrets | Provider API keys, LeanLoop API keys | Envelope encryption or hash only, never logged, never returned |
| Customer content | Prompts, completions, tool args and results | Redacted at SDK and server, stored in object storage encrypted, retention per plan |
| Telemetry metadata | Token counts, model, latency, cost, hashes | Postgres, retention per plan |
| Account data | Emails, names | Postgres |

## 2. Threat model (top risks)

| Threat | Control |
|---|---|
| Cross-tenant data leak | Tenant-scoped repository layer, workspace_id on every row, isolation test suite, RLS in Phase 9 |
| Stolen ingest key used to read data | Ingest keys have `ingest` scope only; read requires separate `read` key |
| Provider key exfiltration | AES-256-GCM per-row DEK, KEK from env/KMS, decrypt only in replay worker memory, redact in logs, no API returns plaintext |
| Prompt injection via stored payloads into judge or explanation LLM | Judge and explainer prompts wrap content in delimiters, instruct to treat as data, outputs constrained to enum + short reason, no tool access for these LLM calls |
| XSS from payload content in UI | Render payloads as text only, never `dangerouslySetInnerHTML`; Markdown explanations sanitized with rehype-sanitize |
| Ingest abuse / DoS | Size limits, rate limits per key, quota enforcement, gzip bomb protection (max decompressed 50 MB) |
| SSRF via webhooks or importers | Allowlist schemes https only, block private IP ranges, DNS rebinding check |
| Supply chain | pnpm lockfile, `pnpm audit` in CI, Renovate, provenance on published SDK |
| Insider access | Production DB access via audited bastion only, least privilege |

## 3. Privacy controls

- Payload modes per project: `full`, `truncated` (default), `hash_only`.
- SDK-side redaction runs before data leaves the process. Built-in patterns: emails, phone numbers, credit cards (Luhn), API keys (common prefixes), JWTs. Configurable.
- Server-side redaction runs again on ingest.
- No training of any model on customer content. Aggregate detector statistics (counts, ratios) used to tune thresholds only with workspace opt-in.
- Replays run on the customer's own provider keys. Customer content goes only to the provider the customer already uses, plus the judge model the customer selects (same key).
- Data deletion: project deletion purges spans, payload objects and findings within 24 hours. Workspace deletion within 7 days.
- Retention per plan enforced nightly.
- Region: US by default; EU region in Phase 9.

## 4. Application security baseline

- HTTPS only, HSTS.
- Secure cookies (HttpOnly, SameSite=Lax, Secure).
- CSRF protection for server actions (Next.js built-in origin check plus Better Auth).
- Content Security Policy with nonces.
- Zod validation on every input, at API and server action boundaries.
- Passwordless auth; OAuth state and PKCE.
- API keys: 32 bytes random, base62, prefix `ll_live_` or `ll_test_`, stored as sha256 with server pepper, shown once.
- Audit events (Phase 9): key creation, member changes, data export, replay runs.
- Dependency and secret scanning in CI (gitleaks).
- Logs: pino redact paths for `authorization`, `apiKey`, `request.messages`, `response.content`.

## 5. Compliance path

| Milestone | When |
|---|---|
| Privacy policy, DPA template, subprocessor list | Before first paid customer |
| Security page + responsible disclosure | Launch |
| SOC 2 Type I readiness (Vanta/Drata) | After $20k MRR or first enterprise demand |
| Self-hosted option | Phase 9 |

## 6. Subprocessors (planned)

Hosting (Vercel, Fly.io or Railway), database (Neon or AWS), Redis host, Cloudflare R2, Resend, Stripe, Sentry. List kept public.
