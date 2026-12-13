# Run LeanLoop Locally - Quick Start

See [LeanLoop progress](docs/PROGRESS.md) for current local verification and production launch work.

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
docker compose -f infra/docker-compose.yml ps  # PostgreSQL, Redis, and Mailpit should be healthy
```

### 5. Setup Database
```powershell
$env:DATABASE_URL = "postgresql://postgres:postgres@127.0.0.1:5432/leanloop"
pnpm --filter @leanloop/db db:migrate
# Optional demo data
pnpm --filter @leanloop/db db:seed
```

## Running the Application

After installing dependencies and starting Docker, build the shared packages that the apps load from their build outputs.

```powershell
pnpm --filter @leanloop/core build
pnpm --filter @leanloop/db build
pnpm --filter @leanloop/ingest build
pnpm --filter @leanloop/sdk build
```

Open three PowerShell terminals in the repository root. Start one process in each terminal:

```powershell
# Dashboard
$env:PORT = "3000"
$env:DATABASE_URL = "postgresql://postgres:postgres@127.0.0.1:5432/leanloop"
$env:REPLAY_API_URL = "http://127.0.0.1:3001"
$env:API_KEY_PEPPER = node --env-file-if-exists=.env -e 'process.stdout.write(process.env.API_KEY_PEPPER || "dev-pepper")'
pnpm --filter leanloop-web dev --hostname 127.0.0.1
```

```powershell
# API
$env:PORT = "3001"
$env:HOST = "127.0.0.1"
$env:DATABASE_URL = "postgresql://postgres:postgres@127.0.0.1:5432/leanloop"
$env:REDIS_URL = "redis://127.0.0.1:6379"
pnpm --filter leanloop-api dev
```

```powershell
# Worker
$env:DATABASE_URL = "postgresql://postgres:postgres@127.0.0.1:5432/leanloop"
$env:REDIS_URL = "redis://127.0.0.1:6379"
pnpm --filter leanloop-worker dev
```

Open http://127.0.0.1:3000 and check http://127.0.0.1:3001/v1/health. Use the same local API key pepper on the dashboard and API.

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
pnpm --filter @leanloop/cli build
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

## Import your traces from a JSONL file

Set `S3_BUCKET` and the storage credentials on both the API and worker. Use `S3_ENDPOINT` for a custom S3 origin. Use dedicated local or staging storage for testing. The upload and job records are kept in Redis for seven days. Enable Redis persistence where jobs must survive a Redis restart.

1. Open `/onboarding` and choose **File import**. Use a project ingest key and the project ID shown in Settings.
2. Save one native span JSON object per line in `runs.jsonl`. Include `traceId`, `spanId`, `name`, `kind`, ISO 8601 `startTime` and `endTime`, and `status`. A file can be up to 200 MiB and an individual line up to 2 MiB.
3. Run the example on the screen. The API checks the uploaded size, then returns a job ID. Watch progress until the worker finishes and open **Traces**.
4. Check the completed job's `successCount` and `errorCount`. Valid spans on other lines still import when a line contains invalid JSON or an invalid span.

## Set an automatic outcome rule

Use the project's ingest key as the bearer token. Send `POST /v1/outcomes/rules` with an object such as `{"rule":{"type":"contains","value":"checkout completed"},"outcomeOnMatch":"success"}`. A rule matches a span name without regard to case. Add a `taskType` property when the rule should only apply to one task type.

Use `GET /v1/outcomes/rules` to list rules, `PUT /v1/outcomes/rules/{id}` to replace a rule, and `DELETE /v1/outcomes/rules/{id}` to remove it. When several rules match, the newest rule wins. Explicit SDK outcomes and events take precedence. Rule changes apply when a trace is processed.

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
- **Hot reload**: Enabled for the dashboard. Restart the API and worker after changing their source.
- **Worker**: Processes jobs asynchronously
- **Database**: Run migrations explicitly before starting the apps.

---

**Questions?** See `LOCAL_SETUP_GUIDE.md` for detailed troubleshooting or read `CLAUDE.md` for project context.
