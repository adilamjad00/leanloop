# Running LeanLoop Locally

This guide walks you through setting up and running LeanLoop on your machine.

## Prerequisites

- **Node.js 22+**: https://nodejs.org
- **pnpm 9+**: `npm install -g pnpm`
- **Docker & Docker Compose**: https://docker.com/products/docker-desktop
- **Git**

## Quick Start (5 minutes)

### 1. Clone & Install

```bash
cd leanloop
pnpm install
```

### 2. Start Infrastructure

```bash
docker compose -f infra/docker-compose.yml up -d
```

This starts:
- **PostgreSQL 16** on port 5432
- **Redis 7** on port 6379
- **MinIO** (S3 compatible) on ports 9000-9001
- **Mailpit** (dev email) on ports 1025/8025

Verify:
```bash
docker ps
```

You should see 5 containers running.

### 3. Setup Database

```bash
pnpm db:migrate
pnpm db:seed  # Optional: create demo data
```

### 4. Start Development

```bash
# Terminal 1: Web + API
pnpm dev

# Terminal 2: Worker (in new terminal)
pnpm --filter leanloop-worker dev

# Terminal 3: CLI (optional, for testing)
pnpm --filter leanloop exec leanloop audit examples/traces/wasteful-agent.jsonl
```

### 5. Access the Application

| Service | URL |
|---------|-----|
| Web App | http://localhost:3000 |
| API | http://localhost:3001 |
| MinIO | http://localhost:9001 |
| Mailpit | http://localhost:8025 |

## Environment Variables

Create `.env.local` from `.env.example`:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your settings:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/leanloop
REDIS_URL=redis://localhost:6379

S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=leanloop

BETTER_AUTH_SECRET=your-secret-key-here

# For LLM features (optional)
ANTHROPIC_API_KEY=sk-ant-...

# For Polar billing (optional)
POLAR_ACCESS_TOKEN=polar_oat_...
POLAR_WEBHOOK_SECRET=whsec_...
POLAR_ENVIRONMENT=sandbox
POLAR_PRODUCT_EARLY=
POLAR_PRODUCT_STARTER=
POLAR_PRODUCT_PROFESSIONAL=
```

## Project Structure

```
leanloop/
├── apps/
│   ├── web/              # Next.js dashboard (port 3000)
│   ├── api/              # Fastify API (port 3001)
│   └── worker/           # BullMQ workers
├── packages/
│   ├── core/             # Core types & detectors
│   ├── db/               # Database layer
│   ├── sdk-ts/           # TypeScript SDK
│   └── cli/              # CLI tool
├── infra/
│   └── docker-compose.yml # Local services
└── docs/                 # Documentation
```

## Common Commands

### Build

```bash
pnpm build          # Build all packages
pnpm typecheck      # Run TypeScript checks
pnpm lint           # Run linter (Biome)
```

### Testing

```bash
pnpm test                              # Run all tests
pnpm --filter @leanloop/detectors test # Test detectors
pnpm --filter leanloop-api test        # Test API
```

### Database

```bash
pnpm db:migrate              # Run migrations
pnpm db:generate             # Generate Drizzle types
pnpm db:seed                 # Seed demo data
pnpm db:studio               # Open Drizzle Studio
```

### CLI

```bash
pnpm --filter leanloop exec leanloop --help
pnpm --filter leanloop exec leanloop audit traces.jsonl
pnpm --filter leanloop exec leanloop audit traces.jsonl --format json
```

## First Run: Create an Account

1. Go to http://localhost:3000
2. Click "Sign In"
3. Enter your email (any email, it's local)
4. Check Mailpit (http://localhost:8025) for magic link
5. Click the link to verify
6. Create a workspace

## Stopping Services

### Stop Workers
```bash
# Press Ctrl+C in each terminal
```

### Stop Infrastructure
```bash
docker compose -f infra/docker-compose.yml down
```

### Full Cleanup
```bash
docker compose -f infra/docker-compose.yml down -v  # Remove volumes
```

## Troubleshooting

### Port Already in Use
```bash
# Find process using port 3000
lsof -i :3000

# Or on Windows PowerShell
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess
```

### Database Connection Failed
```bash
# Check PostgreSQL is running
docker logs leanloop-postgres-1

# Verify connection string in .env.local
# Should be: postgresql://postgres:postgres@localhost:5432/leanloop
```

### Worker Not Processing Jobs
```bash
# Check Redis is running
docker logs leanloop-redis-1

# Check worker logs in terminal
```

### ModuleNotFoundError
```bash
# Reinstall dependencies
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

### esbuild Version Mismatch
```bash
# Clear cache and rebuild
pnpm install --force
pnpm build --force
```

## Next Steps

- **Add a project**: Dashboard → New Project
- **Generate API key**: Settings → API Keys
- **Send traces**: 
  ```bash
  curl -X POST http://localhost:3001/v1/ingest \
    -H "Authorization: Bearer YOUR_API_KEY" \
    -H "Content-Type: application/json" \
    -d '{...}'
  ```
- **Test CLI**: `pnpm --filter leanloop exec leanloop audit examples/traces/wasteful-agent.jsonl`
- **View findings**: Dashboard → Findings

## Development Tools

### Drizzle Studio (Database GUI)
```bash
pnpm db:studio
# Opens http://local.drizzle.studio
```

### TypeScript Checking
```bash
pnpm typecheck      # Check all packages
pnpm typecheck --watch  # Watch mode
```

### Linting
```bash
pnpm lint           # Check all
pnpm lint --fix     # Auto-fix issues
```

## Performance Tips

- Use `--filter` to run commands on specific packages:
  ```bash
  pnpm --filter @leanloop/detectors test  # Just detectors
  pnpm --filter leanloop-web dev          # Just web app
  ```
- Hot reload is enabled for dev servers
- Database queries are logged to console (dev mode)

## Monorepo Layout

Use Turborepo to manage multiple packages:

```bash
pnpm dev            # Start all dev servers
pnpm build          # Build all packages
pnpm test           # Test all packages
pnpm lint           # Lint all code
```

Filter to specific workspaces:

```bash
pnpm --filter @leanloop/core build
pnpm --filter leanloop-api test
pnpm --filter leanloop exec  # Run CLI
```

## Stack

| Layer | Tools |
|-------|-------|
| Frontend | Next.js 15, React 19, Tailwind, shadcn/ui |
| Backend | Fastify 5, Drizzle ORM |
| Database | PostgreSQL 16, Redis 7 |
| Storage | MinIO (S3 compatible) |
| Jobs | BullMQ, Redis |
| Testing | Vitest, Playwright |
| Linting | Biome, TypeScript |
| Monorepo | Turborepo, pnpm |

## Questions?

- Check `/docs` for detailed documentation
- Read `CLAUDE.md` for engineering guidelines
- See `docs/TECHNICAL_ARCHITECTURE.md` for system design

---

**Last Updated**: November 2026
**Status**: Production-ready for beta launch
