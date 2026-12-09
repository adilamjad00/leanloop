# Run LeanLoop Locally - Quick Start

## Status: Ready to Launch 🚀

The project is production-ready with all 6 phases complete. Follow these steps to run locally.

## Setup (One-time)

### 1. Verify Prerequisites
```bash
node --version    # Should be 22+
pnpm --version    # Should be 9+
docker --version  # Should be installed
```

### 2. Install Dependencies
```bash
cd leanloop
pnpm install
```

**Note**: You may see warnings about `NPM_TOKEN` in `.npmrc` - this is expected for local development and can be ignored.

### 3. Configure Environment
```bash
cp .env.example .env
```

`apps/api` and `apps/worker` load the repo-root `.env` automatically (`--env-file-if-exists=../../.env`). `apps/web` reads `apps/web/.env.local`, which already holds the local defaults. Fill the encryption/auth values in the root `.env` (leave them empty and the API falls back to dev values, but encrypted provider credentials and replays will not work):

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/leanloop
REDIS_URL=redis://localhost:6379
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=leanloop
KEK_BASE64=<base64 of 32 random bytes, e.g. `openssl rand -base64 32`>
API_KEY_PEPPER=<long random string>
BETTER_AUTH_SECRET=<long random string>
```

### 4. Start Docker Infrastructure
```bash
docker compose -f infra/docker-compose.yml up -d
```

Verify containers started:
```bash
docker ps  # Should see 5 containers
```

### 5. Setup Database
```bash
pnpm db:migrate    # Run migrations
pnpm db:seed       # Optional: add demo data
```

## Running the Application

### Port note

Some shells export `PORT=0`. Next.js and the API then bind to a random port. Always set both ports:

```bash
PORT=3000 pnpm --filter leanloop-web dev
PORT=3001 HOST=127.0.0.1 pnpm --filter leanloop-api dev
```

### Option A: Start Everything (Easiest)
```bash
PORT=3000 pnpm dev
```

This starts:
- **Web App** on http://localhost:3000
- **API** on http://localhost:3001
- **Worker** processes (background)

`PORT` from the parent shell applies to the API too, so pass `PORT=3000` only when starting apps separately.

**Note**: Takes 30-60 seconds for first build. Watch for "ready" messages in the console.

### Option B: Start Services Separately (For Development)

**Terminal 1 - Web + API:**
```bash
cd apps/web
pnpm dev
# Waits for API to be ready, then starts on http://localhost:3000
```

**Terminal 2 - Worker (New Terminal):**
```bash
cd apps/worker
pnpm dev
# Processes background jobs (ingest, detection, etc.)
```

**Terminal 3 - API (New Terminal, if needed):**
```bash
cd apps/api
pnpm dev
# Runs on http://localhost:3001
```

## Sign in to a local workspace

The dashboard requires a one-time code for an existing workspace member. From the project root, issue a code for that member and workspace, using the local database.

```powershell
$env:DATABASE_URL = "postgresql://postgres:postgres@127.0.0.1:5432/leanloop"
pnpm --filter @leanloop/db exec tsx src/issue-sign-in-code.ts member@example.com workspace-slug
```

Open http://127.0.0.1:3000/auth and enter the code. It expires after 15 minutes or on first use. The workspace administrator provisions members before issuing codes.

## Test the System

### Via CLI
```bash
# Audit sample traces
pnpm --filter leanloop build
node packages/cli/dist/cli.js audit examples/traces/wasteful-agent.jsonl
```

The bundled wasteful sample should report at least five findings, including a repeated-step finding.

### Via Dashboard
1. Go to dashboard
2. Settings → API Keys → Create Key
3. Use key to send traces (see docs/API_DESIGN.md)
4. Dashboard → Findings to see results

## Replay a model step locally

Open a GPT-4o span on the Traces page and select **Test replay recipe**. Choose a model swap or a candidate output-token cap, enter the original prompt if it is approved for the provider, and set a budget. Compare exact text or JSON values. Passing comparisons offer a Markdown patch with the request-setting change and a link to the source trace.

Set `REPLAY_WORKSPACE_ID` to the permitted workspace ID in both the API and worker environments. Set `REPLAY_OPENAI_API_KEY` securely in the worker’s environment for live provider calls. When the dashboard and API run on different hosts, set the web server’s `REPLAY_API_URL` to the API origin. The dashboard signs replay requests with the current workspace session.

For local integration testing, the worker accepts `REPLAY_TEST_ORIGIN` on HTTP loopback (127.0.0.1). It does not send provider credentials to the test endpoint. Test results are labeled in the replay evidence. The worker checks an estimated maximum cost before either request, and a pass requires equivalent completed responses and a lower estimated candidate cost.

## Local Phase 5 retention

Set `RETENTION_ENABLED=true` in the worker environment to schedule a daily 90-day sweep at midnight UTC. It uses the trace's last recorded span. Run manual jobs from a trusted operator session with `REDIS_URL` pointing to the intended environment.

```powershell
pnpm --filter leanloop-worker exec tsx src/retention-command.ts old_traces WORKSPACE_UUID PROJECT_UUID 90
pnpm --filter leanloop-worker exec tsx src/retention-command.ts project_deletion WORKSPACE_UUID PROJECT_UUID
pnpm --filter leanloop-worker exec tsx src/retention-command.ts workspace_deletion WORKSPACE_UUID
```

Project and workspace jobs remove the scoped rows and configured object versions. Set the worker’s object bucket and credentials to the same storage used by the API. The operator should stop writes to a project before purging it and let previously-issued upload URLs expire. Without a configured bucket, database-only purge is supported for local projects without stored trace payloads.

## Useful URLs When Running

| Service | URL |
|---------|-----|
| **Dashboard** | http://localhost:3000 |
| **API** | http://localhost:3001/health |
| **MinIO Console** | http://localhost:9001 (minioadmin/minioadmin, only when the MinIO services are enabled) |
| **Email (Mailpit)** | http://localhost:8025 |
| **API Docs** | See `/docs` endpoint |
| **Drizzle Studio** | Run `pnpm db:studio` |

## Troubleshooting

### "Port already in use"
```bash
# Find what's using port 3000
# macOS/Linux
lsof -i :3000

# Windows PowerShell
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess
```

### "Cannot connect to database"
```bash
# Check PostgreSQL is running
docker logs leanloop-postgres-1

# Verify connection string
# Should be: postgresql://postgres:postgres@localhost:5432/leanloop
```

### "Workers not processing jobs"
```bash
# Check Redis is running
docker logs leanloop-redis-1

# Verify worker output has "Connected to Redis"
```

### "Module not found"
```bash
# Reinstall dependencies
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

## Stop Services

### Stop All
```bash
# Press Ctrl+C in each terminal
```

### Stop Only Infrastructure
```bash
docker compose -f infra/docker-compose.yml down
```

### Full Cleanup
```bash
# Remove containers, volumes, and all data
docker compose -f infra/docker-compose.yml down -v
```

## Commands Reference

```bash
# Development
pnpm dev              # Start all services
pnpm build            # Build all packages
pnpm typecheck        # Type check
pnpm lint             # Lint code
pnpm test             # Run tests

# Database
pnpm db:migrate       # Run migrations
pnpm db:seed          # Seed demo data
pnpm db:studio        # Open Drizzle GUI

# CLI
node packages/cli/dist/cli.js audit traces.jsonl

# Filter specific packages
pnpm --filter @leanloop/detectors test
pnpm --filter leanloop-web dev
```

## Next: Explore Features

1. **Dashboard**: Navigate around the UI
2. **Onboarding**: Try the setup wizard
3. **CLI**: Run the CLI tool on sample traces
4. **Settings**: Configure API keys and projects
5. **Detectors**: See the 8 waste detection algorithms
6. **Docs**: Read `/docs` for full documentation

## Architecture Overview

```
LeanLoop Local Environment:

┌─────────────────────────────────────────────────────┐
│  Web App (Next.js)                  :3000          │
│  - Dashboard UI                                     │
│  - Onboarding wizard                                │
│  - Settings & project management                    │
└──────────────┬──────────────────────────────────────┘
               │
┌──────────────▼──────────────────────────────────────┐
│  API (Fastify)                      :3001          │
│  - Ingest spans & traces                            │
│  - OTLP endpoint                                    │
│  - Billing API                                      │
│  - File upload                                      │
└──────────────┬──────────────────────────────────────┘
               │
┌──────────────▼──────────────────────────────────────┐
│  BullMQ Worker                                     │
│  ├─ ingest-batch (store spans)                     │
│  ├─ assemble (build graphs)                        │
│  ├─ detect (run 8 detectors)                       │
│  ├─ aggregate (roll up findings)                   │
│  ├─ rollup (daily CPST)                            │
│  ├─ explain (LLM explanations)                     │
│  ├─ import-file (batch processing)                 │
│  └─ replay (test patches)                          │
└──────────────┬──────────────────────────────────────┘
               │
┌──────────────▼──────────────────────────────────────┐
│  Data Layer                                         │
│  ├─ PostgreSQL :5432                                │
│  ├─ Redis :6379                                     │
│  ├─ MinIO S3 :9000                                  │
│  └─ Mailpit :1025 (email)                           │
└─────────────────────────────────────────────────────┘
```

## Performance Notes

- **First build**: 30-60 seconds (TypeScript compilation)
- **Hot reload**: Enabled for web & API (changes reflect ~2-5s)
- **Worker**: Processes jobs asynchronously
- **Database**: Migrations run automatically on startup

## Ready to Launch!

This setup is the same as running on a production server. The local environment has:
- ✅ Full auth system
- ✅ All 8 detectors
- ✅ Complete dashboard
- ✅ Billing system
- ✅ Worker pipeline
- ✅ LLM integration (optional)

Start with `pnpm dev` and explore! 🚀

---

**Questions?** See `LOCAL_SETUP_GUIDE.md` for detailed troubleshooting or read `CLAUDE.md` for project context.
