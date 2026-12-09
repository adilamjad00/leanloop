# Native ingest load test

Run k6 from the repo root against an isolated local workspace and a project-scoped ingest key. The default run sends 20 batches per second with 50 spans each for 30 seconds, equivalent to 1,000 offered spans per second. Each batch contains one detectable repeated tool call so worker processing can be checked.

```powershell
$env:API_URL = "http://127.0.0.1:3001"
$env:RUN_ID = "load-" + [guid]::NewGuid().ToString("N")
# Set API_KEY and PROJECT_ID for the isolated test project before running.
k6 run tests/load/ingest.js
```

For a reproducible baseline, close unrelated workloads and use a fresh project and key. Set `INGEST_CONCURRENCY` in the worker environment to tune the number of concurrent jobs.

The primary threshold is p95 below 150 ms for accepted requests. The run also checks that fewer than 1% fail, accepted batches return their job IDs and span counts, and k6 drops no iterations. Count the project's traces and findings after the worker drains its queue. Longer runs with one key can hit the per-key limit, which should be reported separately from API performance.

The same script runs in the k6 Docker image. On Docker Desktop, use `host.docker.internal` and ensure the local test API is reachable from that container, or use the native executable with the API bound to loopback.

## Verified local baseline

On December 6, 2026, k6 accepted 601 batches and 30,050 spans in about 30 seconds with `INGEST_CONCURRENCY=1`. Accepted-request p95 was 145.98 ms. There were no failed requests or dropped iterations. The worker had assembled 472 batches after 91.2 seconds of drain time. A later database check confirmed all 601 assembled traces and one finding with 601 occurrences.
