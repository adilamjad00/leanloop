# Phase 5 security checks

## Local controls

- [x] Dashboard reads require a session and workspace membership.
- [x] Native ingest and upload authorization resolve a project-scoped key and reject a mismatched project.
- [x] Replay requires a workspace session. Starting experiments also requires an administrator.
- [x] API rate limiting hashes its subjects and gives Redis counters an expiry in the same operation.
- [x] API CORS uses the origins in `CORS_ORIGINS`. Configure the exact allowed origins when browser clients need cross-origin access.
- [x] API responses use Helmet headers. Error logging omits credentials and body content.
- [x] URL validation blocks unsupported protocols, credentials in URLs, common internal IP ranges, and protocol-relative redirects.

The URL validator checks literal inputs. An integration that fetches arbitrary hosts must also validate resolved addresses and redirects. Live Replay uses a fixed provider endpoint. Its loopback fixture is restricted to local development.

## Release checks

- [x] Scan Git history using `gitleaks git . --redact`. The two matches were placeholder Authorization headers in the setup guide and onboarding example.
- [x] Run `pnpm audit --audit-level=moderate`. Removing unused Better Auth reduced the result from 71 to 28 advisories.
- [ ] Resolve the remaining advisories before release. The latest audit reports 3 critical, 8 high, 15 moderate, and 2 low. Remaining critical findings are in the test toolchain.
- [ ] Repeat workspace authorization and header checks on the pilot deployment.
- [ ] Verify versioned object purges against the pilot storage bucket.

The dashboard uses administrator-issued one-time codes. Production email delivery, OAuth, and operational compliance certifications require separate verification.
