# LeanLoop Deployment Guide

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
