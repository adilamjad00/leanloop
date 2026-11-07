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
cp .env.example .env.local
```

Edit `.env.local` if needed (defaults work for local):
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/leanloop
REDIS_URL=redis://localhost:6379
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=leanloop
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

### Option A: Start Everything (Easiest)
```bash
pnpm dev
```

This starts:
- **Web App** on http://localhost:3000
- **API** on http://localhost:3001
- **Worker** processes (background)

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

## First Time: Create Account & Project

1. Open http://localhost:3000
2. Click "Sign In"
3. Enter any email (local development)
4. Check Mailpit (http://localhost:8025) for magic link
5. Click link to verify account
6. Create workspace: "My Workspace"
7. Create project: "Demo Project"

## Test the System

### Via CLI
```bash
# Audit sample traces
pnpm --filter leanloop exec leanloop audit examples/traces/wasteful-agent.jsonl
```

Expected output:
```
┌─────────────────────────────────┐
│ Findings                        │
├─────────────────────────────────┤
│ D1_LOOP: Repeated steps    245  │
│ D3_UNCACHED: Prompts       189  │
└─────────────────────────────────┘
```

### Via Dashboard
1. Go to dashboard
2. Settings → API Keys → Create Key
3. Use key to send traces (see docs/API_DESIGN.md)
4. Dashboard → Findings to see results

## Useful URLs When Running

| Service | URL |
|---------|-----|
| **Dashboard** | http://localhost:3000 |
| **API** | http://localhost:3001/health |
| **MinIO Console** | http://localhost:9001 (minioadmin/minioadmin) |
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
pnpm --filter leanloop exec leanloop audit traces.jsonl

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
