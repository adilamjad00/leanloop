# LeanLoop Deployment Guide

## Deploy the dashboard to Vercel

Vercel hosts `apps/web`. Railway is the chosen host for the long-running API and worker, PostgreSQL, and Redis.

1. Push this repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Set **Root Directory** to `apps/web`. Keep the detected framework as Next.js. Leave the install and build commands empty; Vercel installs the pnpm workspace from the repository root.
4. Add these environment variables for Production and Preview:

```env
DATABASE_URL=postgresql://...        # managed Postgres, with the migrations applied
REPLAY_API_URL=https://api.your-domain.com
BETTER_AUTH_SECRET=<long random value>
API_KEY_PEPPER=<long random value>
```

5. Deploy. Then open the deployment URL and check `/` and `/docs`.
6. Set the API `CORS_ORIGINS` to the Vercel URL, and set the API `WEB_URL` to the same URL.
7. In Polar, set the webhook endpoint to `https://api.your-domain.com/v1/billing/webhook` and copy the signing secret into `POLAR_WEBHOOK_SECRET`.
8. Run `pnpm db:migrate` once against the production database.
9. Sign in with a one-time code and confirm the dashboard shows live data.

The primary public URL is [leanloop7.vercel.app](https://leanloop7.vercel.app). [leanloop-web.vercel.app](https://leanloop-web.vercel.app) is a verified alternate domain on the same Vercel project.

The repository is already linked. To ship a new build from the repository root:

```bash
vercel --prod
```

The CLI deploys the current working tree. A push to `master` also triggers a build because the project is connected to GitHub.

## Connect a staging Preview and verify a trace

1. **Create the Railway project.** Sign in to [Railway](https://railway.com), select a plan, and create a LeanLoop staging project. Add PostgreSQL and Redis and two GitHub services named `api` and `worker`. Use the same approved staging revision for both and keep their root directories at the repository root.
2. **Deploy the backend.** Set `RAILWAY_DOCKERFILE_PATH=/infra/Dockerfile.railway` on both services. Wire `DATABASE_URL` and `REDIS_URL` to the Railway PostgreSQL and Redis service references using their private URLs. Set a staging-only `API_KEY_PEPPER` on the API. The API uses the image's default start command and binds to the Railway-assigned port. Set the worker's custom start command to `pnpm --filter leanloop-worker dev` and keep the worker private. Generate an HTTPS domain only for the API and set its healthcheck to `/v1/health`. Use hash-only payloads for the first trace and configure a separate staging bucket before testing imports. [Railway Dockerfile setup](https://docs.railway.com/builds/dockerfiles)
3. **Migrate and provision the test workspace.** Run `pnpm --filter @leanloop/db db:migrate` once in the Railway API environment, such as in the service's pre-deploy command. For the following operator commands, set `DATABASE_URL` securely to a connection string that is reachable from that shell. Run from the approved checkout, replacing the example owner email. Vercel will also need a reachable connection string for the same database.

   ```powershell
   pnpm --filter @leanloop/db db:migrate
   pnpm --filter @leanloop/db exec tsx src/provision-pilot.ts "Staging Verification" staging-verification owner@example.test "Trace Smoke Test" trace-smoke-test
   pnpm --filter @leanloop/db exec tsx src/issue-sign-in-code.ts owner@example.test staging-verification
   ```

4. **Connect the Vercel Preview.** In the [LeanLoop Vercel project](https://vercel.com/adils-projects-039c0548/leanloop-web), set `DATABASE_URL`, `REPLAY_API_URL` (the staging API HTTPS origin), and `API_KEY_PEPPER` for the staging branch under Preview. Match the API's pepper. Deploy that branch to a protected Preview. Set `WEB_URL` and `CORS_ORIGINS` on the staging API to the exact Preview origin. Confirm `/v1/health` responds and that the worker reports its queues started.
5. **Send a synthetic trace.** Sign in on the Preview with the one-time code and generate an ingest key for **Trace Smoke Test** in Settings. Copy that project's ID. Set `LEANLOOP_STAGING_API`, `LEANLOOP_STAGING_KEY`, and `LEANLOOP_STAGING_PROJECT` in your shell, then run the smoke check.

   ```powershell
   $traceId = "staging-" + [Guid]::NewGuid().ToString("N")
   $now = [DateTime]::UtcNow.ToString("o")
   $body = @{
     projectId = $env:LEANLOOP_STAGING_PROJECT
     sdk = @{ name = "staging-smoke"; version = "1.0" }
     environment = "staging"
     spans = @(@{
       traceId = $traceId; spanId = "root"; kind = "agent"; name = "staging.smoke"
       startTime = $now; endTime = $now; status = "ok"
     })
   } | ConvertTo-Json -Depth 5
   $request = @{
     Method = "Post"
     Uri = "$($env:LEANLOOP_STAGING_API)/v1/ingest/spans"
     Headers = @{ Authorization = "Bearer $($env:LEANLOOP_STAGING_KEY)" }
     ContentType = "application/json"
     Body = $body
   }
   Invoke-RestMethod @request
   Write-Output $traceId
   ```

6. **Verify in the browser.** Open **Traces**, find the exact ID printed by the command, and confirm the `staging.smoke` span appears. Record the Preview URL and trace ID in the progress tracker, then revoke the temporary key.


## Project Status

✅ **Phase 1-3 Complete**: 26/26 implementation tasks delivered
- Core detection engine with 8 detectors
- Full backend infrastructure (API, workers, database)
- Complete frontend dashboard with all pages
- LLM-powered analysis and explanations
- Multi-tenant isolation and security

## Current Issues & Solutions

### 1. TypeScript Configuration (Partially Fixed)
**Status**: Core, Detectors, Analysis building ✓ | SDK has dependency issue

**Fix Applied**:
- Updated all packages to use `composite: true` for project references
- Core now builds successfully

**Remaining**:
- SDK needs uuid dependency fully resolved
- Web app has @radix-ui version mismatch

**Next Steps**:
```bash
# Fix Radix UI version
pnpm -w remove @radix-ui/react-slot
pnpm -w add @radix-ui/react-slot@^1.5.0

# Verify builds
pnpm build
```

### 2. Docker Infrastructure Setup

**Prerequisites**:
- Docker Desktop must be running (start from Windows Start Menu)
- WSL 2 backend (preferred for performance)

**Setup Commands**:
```bash
# Start infrastructure
docker compose -f infra/docker-compose.yml up -d

# Verify services
docker compose -f infra/docker-compose.yml ps

# View logs
docker compose -f infra/docker-compose.yml logs -f
```

**Services Started**:
- PostgreSQL 16 (port 5432, user: leanloop, password: leanloop)
- Redis 7 (port 6379)
- MinIO (S3-compatible, port 9000)
- MailPit (email testing, port 1025, UI: 8025)

### 3. Database Migrations

**Run Migrations**:
```bash
# Ensure Docker containers are running first
docker compose -f infra/docker-compose.yml up -d

# Run migrations
pnpm db:migrate

# Seed demo data
pnpm db:seed
```

**What Gets Created**:
- Auth tables (users, sessions, accounts, workspaces)
- Project and API key management
- Telemetry storage (traces, spans)
- Analysis tables (detector hits, findings)
- Platform admin tables

### 4. Start Development Servers

**Terminal 1 - Web & API**:
```bash
pnpm dev
# Opens http://localhost:3000 (web)
# API runs on port 3001
```

**Terminal 2 - Workers**:
```bash
pnpm --filter leanloop-worker dev
# Starts BullMQ workers for:
# - ingest-batch (10 concurrency)
# - assemble (20 concurrency)
# - detect (20 concurrency)
# - aggregate (5 concurrency)
# - rollup (1 concurrency)
# - import-file (2 concurrency)
# - explain (5 concurrency)
```

**Terminal 3 - CLI Tool** (optional):
```bash
pnpm --filter leanloop exec leanloop audit ../../examples/traces/wasteful-agent.jsonl
```

### 5. Production Build & Deployment

**Build for Production**:
```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run type checking
pnpm typecheck
```

**Environment Setup** (create `.env.local`):
```bash
# Database
DATABASE_URL="postgresql://leanloop:leanloop@localhost:5432/leanloop"

# Redis
REDIS_URL="redis://localhost:6379"

# S3/MinIO
S3_ENDPOINT="http://localhost:9000"
S3_ACCESS_KEY="minioadmin"
S3_SECRET_KEY="minioadmin"
S3_BUCKET="leanloop"
S3_REGION="us-east-1"

# API
API_PORT=3001
API_HOST="http://localhost:3001"

# Web
NEXT_PUBLIC_API_URL="http://localhost:3001"

# LLM (for LLM explanations)
ANTHROPIC_API_KEY="sk-ant-..."
```

**Deploy Steps**:
```bash
# 1. Ensure all builds complete
pnpm build

# 2. Run migrations on target database
pnpm db:migrate

# 3. Start web app (can use pm2, systemd, docker, etc.)
pnpm start --filter leanloop-web

# 4. Start API server
pnpm start --filter leanloop-api

# 5. Start worker processes (can use multiple workers/different machines)
pnpm start --filter leanloop-worker
```

## Private pilot handoff

Confirm the private dashboard and API URLs, an operator connection to the pilot database, the first member’s email, and the name of the agent project. The dashboard, API, and worker need the same pilot database, and the API and worker need the same Redis instance. Apply migrations and confirm the worker is consuming ingest jobs before provisioning the team.

Create the pilot workspace, its initial owner, and the agent project from a trusted operator session with `DATABASE_URL` set to the pilot database.

```powershell
pnpm --filter @leanloop/db exec tsx src/provision-pilot.ts "Pilot Team" pilot-team member@example.com "Agent Runs" agent-runs
pnpm --filter @leanloop/db exec tsx src/issue-sign-in-code.ts member@example.com pilot-team
```

The provisioning command can be rerun for the same owner and project. Deliver the one-time code privately. After signing in, the owner can create a project-scoped ingest key from Settings.

### Verify deployment access

- [ ] Sign in as the pilot member and as a verifier from a separate workspace, using separate browser sessions.
- [ ] Confirm each account can see its own trace, finding, and report export.
- [ ] Confirm a direct link to the other workspace’s trace returns 404 in both directions.
- [ ] Confirm native ingest and signed upload requests for the other project return 403.
- [ ] Confirm anonymous requests redirect to sign-in and a used code cannot establish another session.

### Review the first agent run

1. Have the team send one real run to the pilot API with its project-scoped key, or arrange an approved trace export. Use run metadata and hashes where possible. Keep secrets and customer content out of attributes and payload metadata.
2. Confirm the trace and worker results in the pilot project. If a finding appears, share its evidence link in the agreed review channel.
3. Review the repeated steps, the estimated cost, and one change the team could try. If no detector fires, report that outcome and agree which run to inspect next.
4. Record the team’s feedback and the next action in the pilot notes.

## Testing the Setup

### 1. Create Test Project via Web UI
- Navigate to http://localhost:3000
- Sign up with email/OAuth
- Create a new project
- Get API key from Settings

### 2. Generate Test Traces
```bash
# Using SDK
curl -X POST http://localhost:3001/v1/ingest/spans \
  -H "Authorization: Bearer <your-api-key>" \
  -H "Content-Type: application/json" \
  -d @examples/traces/sample-spans.jsonl

# Or upload file via dashboard
```

### 3. View in Dashboard
- Check Traces page for incoming data
- View Findings after worker processes complete (10-30 seconds)
- See waste analysis and recommendations

## Architecture Overview

```
┌─────────────────────────────────────────────┐
│           Web App (Next.js)                 │
│  (Dashboard, Onboarding, Settings)          │
└──────────────┬──────────────────────────────┘
               │ HTTP/WebSocket
┌──────────────▼──────────────────────────────┐
│        API (Fastify)                        │
│  (Ingest, Auth, Projects, Files)            │
└──────────────┬──────────────────────────────┘
               │ gRPC/Queue
┌──────────────▼──────────────────────────────┐
│      Worker Pipeline (BullMQ)               │
│  Ingest → Assemble → Detect → Aggregate    │
│                   ↓                          │
│              Rollup (CPST)                  │
│              Explain (LLM)                  │
└──────────────┬──────────────────────────────┘
               │
┌──────────────▼──────────────────────────────┐
│         Data Layer                          │
│  PostgreSQL • Redis • S3 (MinIO)            │
└─────────────────────────────────────────────┘
```

## Troubleshooting

### Port Already in Use
```bash
# Find process using port (e.g., 3000)
lsof -i :3000

# Kill it
kill -9 <PID>
```

### Database Connection Issues
```bash
# Verify PostgreSQL is running
docker compose -f infra/docker-compose.yml ps postgres

# Check logs
docker compose -f infra/docker-compose.yml logs postgres

# Manually test connection
psql postgresql://leanloop:leanloop@localhost/leanloop
```

### Workers Not Processing
```bash
# Check Redis connection
redis-cli ping

# Check BullMQ queues
pnpm --filter leanloop-worker exec node -e "
  const { Queue } = require('bullmq');
  const redis = require('redis');
  const client = redis.createClient();
  client.connect().then(() => {
    const q = new Queue('ingest-batch', { connection: client });
    q.count().then(c => console.log('Jobs:', c));
  });
"
```

### LLM Explanations Not Running
```bash
# Verify Anthropic API key is set
echo $ANTHROPIC_API_KEY

# Check worker logs
docker compose -f infra/docker-compose.yml logs leanloop-worker
```

## Performance Tuning

### Database
```sql
-- Create indexes for common queries
CREATE INDEX idx_traces_workspace_project ON traces(workspace_id, project_id);
CREATE INDEX idx_spans_trace_id ON spans(trace_id);
CREATE INDEX idx_findings_project ON findings(project_id, status);
```

### Redis
```bash
# Monitor performance
redis-cli --stat

# Increase memory if needed
redis-cli CONFIG SET maxmemory 2gb
```

### Worker Concurrency
Adjust in `apps/worker/src/index.ts`:
- Increase for high-throughput scenarios
- Decrease for low-resource environments
- Profile with `--profile` flag

## Monitoring

### Logs
```bash
# Web app
docker compose -f infra/docker-compose.yml logs -f leanloop-web

# API
docker compose -f infra/docker-compose.yml logs -f leanloop-api

# Workers
docker compose -f infra/docker-compose.yml logs -f leanloop-worker
```

### Metrics
- Dashboard shows CPST trends
- Admin can view API usage stats
- Worker job status visible in logs

## Next Steps

1. **Fix remaining build issues** (Radix UI version)
2. **Start Docker infrastructure**
3. **Run database migrations**
4. **Start dev servers in separate terminals**
5. **Test with sample traces**
6. **Deploy to production** (Heroku, AWS, GCP, etc.)

## Support

For issues, check:
1. `docs/TECHNICAL_ARCHITECTURE.md` - System design
2. `docs/API_DESIGN.md` - API endpoints
3. `packages/*/README.md` - Package-specific docs
4. GitHub issues (create with reproduction steps)
