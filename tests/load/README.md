# Load Testing

K6-based load testing for LeanLoop API.

## Setup

### Install k6

**macOS:**
```bash
brew install k6
```

**Linux:**
```bash
sudo apt-get install k6
```

**Windows:**
```powershell
choco install k6
```

Or download from: https://k6.io/docs/getting-started/installation/

## Running Tests

### Local API (Development)

```bash
k6 run ingest.js \
  --vus 10 \
  --duration 30s \
  -e API_URL=http://localhost:3001 \
  -e API_KEY=test-key \
  -e PROJECT_ID=test-project
```

### Production API

```bash
k6 run ingest.js \
  -e API_URL=https://api.leanloop.dev \
  -e API_KEY=$LEANLOOP_API_KEY \
  -e PROJECT_ID=$LEANLOOP_PROJECT_ID
```

### Full Load Test (5 minutes)

```bash
k6 run ingest.js \
  -e API_URL=http://localhost:3001 \
  -e API_KEY=test-key \
  -e PROJECT_ID=test-project
```

This runs the configured stages:
- Ramp up 0 → 10 VUs (30s)
- Ramp up 10 → 50 VUs (2m)
- Ramp up 50 → 100 VUs (2m)
- Sustain 100 VUs (3m)
- Ramp down 100 → 0 VUs (30s)

## Test Results

k6 outputs:
- **Requests/sec**: Throughput
- **p95 / p99 latency**: Response time percentiles
- **Error rate**: Failed requests %
- **Virtual users**: Concurrent connections

Example output:
```
     checks.....................: 99.5% ✓ 15950  ✗ 85
     data_received..............: 2.1 MB
     data_sent..................: 1.8 MB
     http_req_duration..........: avg=285ms p(95)=423ms p(99)=687ms
     http_req_failed............: 0.53%
     http_reqs..................: 8500
     iteration_duration.........: avg=1.28s min=1.00s med=1.25s max=2.56s
     iterations.................: 8415
     vus........................: 5
     vus_max....................: 100
```

## Success Criteria (NFR-01)

Target metrics for private beta:

- ✅ **Throughput**: ≥ 1000 requests/min (≈ 16.7 req/s)
- ✅ **p95 Latency**: < 500ms
- ✅ **p99 Latency**: < 1000ms
- ✅ **Error Rate**: < 10%
- ✅ **Scalability**: Handle 100 concurrent VUs

## Baseline Run (Local)

Before load testing production:

```bash
# Start local infrastructure
docker compose -f infra/docker-compose.yml up -d

# Start API
pnpm --filter leanloop-api dev

# Start worker
pnpm --filter leanloop-worker dev

# Run baseline test
k6 run ingest.js \
  --vus 50 \
  --duration 60s \
  -e API_URL=http://localhost:3001 \
  -e API_KEY=test-key \
  -e PROJECT_ID=test-project
```

Save output:
```bash
k6 run ingest.js ... --out json=baseline.json
```

## Analyzing Results

### Compare Against Baseline

```bash
k6 run ingest.js \
  --out json=current.json \
  ...
```

Then manually compare `baseline.json` vs `current.json`.

### Cloud Testing (Future)

k6 supports uploading results to Grafana Cloud for visualization:

```bash
k6 cloud ingest.js \
  -e API_URL=... \
  -e API_KEY=... \
  -e PROJECT_ID=...
```

## Debugging

### Verbose Logging

```bash
k6 run ingest.js --vus 1 --duration 10s -v
```

### Single Request Test

```bash
k6 run ingest.js --vus 1 --duration 5s
```

### Add Print Statements

Edit `ingest.js`:
```javascript
console.log(`Sending trace ${trace.spans[0].traceId}`);
console.log(`Response: ${res.status}`);
```

## Common Issues

### "Connection refused"
- Ensure API is running: `pnpm --filter leanloop-api dev`
- Check URL: `--vus http://localhost:3001`

### "Unauthorized"
- Check API key: `-e API_KEY=...`
- Verify project exists in database

### "Too many requests"
- Rate limit hit. Start with lower VU count:
  - `--vus 10` instead of 100
  - `--duration 30s` instead of sustained

### High latency
- Check worker queue: are jobs backed up?
- Monitor PostgreSQL: connection pool exhausted?
- Check Redis: memory issues?

## Next Steps

1. Run baseline on local env ✅
2. Run on staging (if available)
3. Run on production (low VU count first)
4. Identify bottlenecks (CPU, memory, I/O)
5. Optimize hot paths
6. Re-test to confirm improvements
