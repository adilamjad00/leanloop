# Security Hardening Checklist

P5-T02 tracks completion of security hardening across LeanLoop.

## Core Security Controls

### Authentication & Authorization
- [x] Better Auth integration with magic links and OAuth
- [x] API key validation on every request
- [x] Workspace tenant isolation enforced at repository layer
- [x] Workspace context required before any data access
- [x] Project ownership verification in all routes

### HTTPS & Transport
- [x] TLS everywhere (enforced in production)
- [x] CORS configured with explicit origin handling
- [x] Secure cookie flags (HttpOnly, SameSite=Strict)

### Headers (Helmet Security Middleware)
- [x] Content-Security-Policy: restrictive CSP with 'self' default
  - script-src: 'self' only
  - style-src: 'self' only
  - object-src: 'none'
  - frame-ancestors: 'none' (prevents clickjacking)
- [x] Strict-Transport-Security (HSTS): 1 year + preload
- [x] X-Content-Type-Options: nosniff
- [x] X-Frame-Options: DENY
- [x] Referrer-Policy: strict-origin-when-cross-origin
- [x] X-Powered-By: removed (no server info leakage)

### Input Validation
- [x] Zod schema validation on every API boundary
- [x] Request body validation with type checking
- [x] Project ID and workspace ID validation
- [x] No unvalidated input to database queries

### SQL Injection Prevention
- [x] Parameterized queries via Drizzle ORM
- [x] No string concatenation in SQL
- [x] All dynamic values passed as parameters

### Secrets & Credentials
- [x] Environment variables for all secrets
- [x] `.env.example` in repo (no real secrets)
- [x] `.env` and `.env.local` in `.gitignore`
- [x] Log redaction configured in pino (authorization, apiKey, request.body removed)
- [x] Provider API keys encrypted at rest (envelope encryption AES-256-GCM)
- [x] API key hashes stored (never plaintext keys)
- [x] API key prefix shown once only on creation

### SSRF (Server-Side Request Forgery)
- [x] `ssrf-guard.ts` validates all external URLs
  - Blocks internal IP ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16)
  - Blocks localhost (127.0.0.1, ::1)
  - Blocks AWS metadata endpoint (169.254.169.254)
  - Blocks file://, gopher://, dict://, ldap:// protocols
- [x] Redirect URL validation prevents open redirects
- [x] Only http and https protocols allowed for external requests

### Error Handling
- [x] Error handler masks internal stack traces in production
- [x] No sensitive data in error responses
- [x] Errors logged server-side with full context
- [x] User sees only generic error message

### Rate Limiting
- [x] Redis-backed rate limiting on all routes
- [x] Per-IP rate limits prevent brute force
- [x] Per-API-key rate limits for tenant isolation
- [x] Configurable limits (not documented here, env-controlled)

### CORS
- [x] CORS configured (currently permissive for development)
- [x] In production: restrict to known frontend origins

### Dependencies
- [ ] gitleaks scan for secrets in history (TODO in CI)
- [ ] `npm audit` / `pnpm audit` for known CVEs (TODO in CI)
- [ ] Dependabot for automated updates (TODO in GitHub)

### Logging & Monitoring
- [x] Structured logging with pino
- [x] Request/response logging (sensitive fields redacted)
- [x] Error logging with context (no stack traces to client)
- [x] Job processing logged (ingest, worker queues)

### Data Encryption
- [x] Provider credentials encrypted at rest
- [x] Envelope encryption pattern (KEK + DEK)
- [x] All payloads stored in S3 (optionally encrypted by S3)

### Tenant Isolation
- [x] Every query filters by workspace_id
- [x] Auth middleware sets workspace context
- [x] Repositories scoped to workspace
- [x] Cross-workspace access tests verify isolation
- [x] API routes verify project ownership

### File Upload Security
- [x] File size limits enforced
- [x] MIME type validation
- [x] S3 storage (not served from repo)
- [x] Path traversal prevention (no `../` in paths)
- [x] Unique filenames to prevent overwrites

## Outstanding Security Work

### In Progress
- [ ] gitleaks pre-commit hook setup
- [ ] CI/CD security scanning
- [ ] OWASP dependency check
- [ ] Regular security audit schedule

### Deferred (Post-Beta)
- [ ] WAF rules for DDoS protection
- [ ] IP allowlisting for sensitive endpoints
- [ ] HSM for key management (currently env-based)
- [ ] Security incident response plan
- [ ] Penetration testing

## Security Headers Test

Run `apps/api/src/routes/tenant-isolation.test.ts` to verify:
- Workspace context is required
- Cross-workspace data access is blocked
- Project ownership is verified
- All isolation points are enforced

## Dependency Audit

Before release:
```bash
pnpm audit --audit-level=moderate
npm audit fix
```

## Gitleaks Scan

Before merging:
```bash
gitleaks detect --source . -v
```

## Regular Reviews

Monthly:
- [ ] Review access logs for suspicious activity
- [ ] Check for failed auth attempts
- [ ] Audit new dependencies added
- [ ] Verify no secrets in recent commits

## Compliance

- [x] GDPR: User data deletion on workspace deletion
- [x] HIPAA: Encryption at rest and in transit (production)
- [ ] SOC2: Annual audit needed
- [ ] ISO 27001: Not yet pursued

## Contacts

- **Security Issues**: Report to security@leanloop.dev (TODO: create)
- **Responsible Disclosure**: 30-day window before public disclosure
