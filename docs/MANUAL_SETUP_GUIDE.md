# Manual setup guide

Three tasks need accounts and secrets that only you can create. Each step says what to do and how to check it.

## 1. Object storage (S3 or MinIO)

LeanLoop stores large trace files in an S3-compatible bucket. Locally the bucket runs in MinIO. In production use Cloudflare R2, AWS S3, Backblaze B2, or any S3 API.

### Option A: local MinIO

1. Open `infra/docker-compose.yml`.
2. Remove the `#` in front of the `minio` and `minio-setup` blocks. The image pull failed from this machine, so try again on your network, or use Option B.
3. Run `docker compose -f infra/docker-compose.yml up -d`.
4. Open http://127.0.0.1:9001 and sign in with `minioadmin` / `minioadmin`.
5. Confirm the bucket `leanloop` exists.
6. Set these values in `.env`:

```env
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=leanloop
S3_REGION=us-east-1
```

### Option B: hosted bucket (recommended for production)

1. Create a bucket at your provider. Turn on private access.
2. Create an access key with read and write rights on that bucket only.
3. Add a CORS rule that allows `PUT` and `GET` from your web origin.
4. Set the same five `S3_*` values in `.env` (local) and in the Vercel project (production). Use the provider endpoint, for example `https://<account>.r2.cloudflarestorage.com`.
5. Set `S3_FORCE_PATH_STYLE=true` if the provider needs path-style URLs.

### Check it works

1. Start the API and worker: `PORT=3001 pnpm --filter leanloop-api dev` and `pnpm --filter leanloop-worker dev`.
2. Sign in to the dashboard, open a project, and upload a trace file.
3. Confirm the import row reaches `done` and the traces appear.
4. Confirm the object appears in the bucket under the workspace and project prefix.
5. Run the retention command from `RUN_LOCALLY.md` with `RETENTION_ENABLED=true`, then confirm the old objects are gone.

## 2. npm publication

### Prepare

1. Decide the package name (D-001) and the license (D-011). Add a `LICENSE` file at the repository root.
2. Create an npm account. Turn on 2FA.
3. Create an automation token: npm → Access Tokens → Granular Access Token → Publish.
4. Put the token in `.npmrc` as `//registry.npmjs.org/:_authToken=${NPM_TOKEN}`, and set `NPM_TOKEN` in your shell. Never commit it.
5. If the name is taken, change `name` in the root `package.json` and in the package manifests.

### Publish

```bash
pnpm install
pnpm build
pnpm --filter leanloop pack --dry-run
pnpm --filter @leanloop/sdk pack --dry-run
pnpm --filter @leanloop/core pack --dry-run
```

Check that each tarball contains `dist`, `README.md`, and `package.json`, and no `.env` or test files. Then publish in dependency order:

```bash
pnpm --filter @leanloop/core publish --access public --provenance
pnpm --filter @leanloop/sdk publish --access public --provenance
pnpm --filter leanloop publish --access public --provenance
```

The tag workflow in `.github/workflows` can do the same on a `v*` tag when `NPM_TOKEN` is set as a repository secret.

### Check it works

```bash
mkdir /tmp/leanloop-check && cd /tmp/leanloop-check
npm init -y
npm install leanloop @leanloop/sdk
npx leanloop audit <path-to-trace.jsonl>
```

A run on `examples/traces/wasteful-agent.jsonl` must report at least five findings.

## 3. Live replay

Live replay sends one original model call and one changed call to your provider, then compares the results. It needs a provider key and the workspace that may use it.

1. Generate the key encryption secret and add it to `.env`:

```bash
openssl rand -base64 32
```

```env
KEK_BASE64=<paste the output>
```

2. Add a provider key. Set `REPLAY_OPENAI_API_KEY` in the worker environment, or save a workspace key from the dashboard Replay page. The worker decrypts it; no API returns it.
3. Set `REPLAY_WORKSPACE_ID=<workspace uuid>` in both the API and the worker environment. Only this workspace can start replays.
4. Set a judge model key (for example `JUDGE_OPENAI_API_KEY`) so the pairwise judge can score quality.
5. Start the stack: `PORT=3000 pnpm --filter leanloop-web dev`, `PORT=3001 pnpm --filter leanloop-api dev`, `pnpm --filter leanloop-worker dev`.
6. Open a GPT-4o span, choose **Test replay recipe**, pick a model swap or an output-token cap, and set a budget.
7. Run one replay. Confirm the pair is saved, the cost drops, and the verdict is `pass`.
8. Open the finding, export the patch, and apply it to your agent.

If a call fails with HTTP 429, wait and retry. If it fails with 401, the provider key is wrong or has no credit.
