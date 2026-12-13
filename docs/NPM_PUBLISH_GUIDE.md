# Publish the LeanLoop npm packages

| Package | Purpose | License |
| --- | --- | --- |
| `@leanloop/core` | Shared schemas and cost helpers used by the SDK | MIT |
| `@leanloop/sdk` | TypeScript SDK | MIT |
| `@leanloop/cli` | Offline auditing with the `leanloop` command | MIT |

The public project is [LeanLoop](https://leanloop7.vercel.app), and the release source is [adilamjad00/leanloop](https://github.com/adilamjad00/leanloop). Package-level licenses cover the three published packages.

## Authorize the first release

1. Sign in to npm, enable 2FA, and create or gain publish access to the `@leanloop` organization.
2. Review and merge the release changes into the GitHub repository. The release workflow is `.github/workflows/publish.yml`.
3. For the first release, authorize the workflow with npm. For packages that already exist, configure a GitHub trusted publisher with owner `adilamjad00`, repository `leanloop`, workflow filename `publish.yml`, and permission to publish. For a package that does not yet exist, create a short-lived granular npm publish token limited to the organization scope, with CI publishing enabled. Add it directly as the GitHub Actions repository secret `NPM_TOKEN`.
4. In GitHub Actions, run **Publish LeanLoop package** for `core`, then `sdk`, then `cli`. Each run verifies all three local archives before publishing the one selected. It requests provenance from the public GitHub repository.
5. Once all first releases are live, configure trusted publishing for each package. Remove the bootstrap secret and revoke the token once the trusted publisher is confirmed. Later releases use short-lived OIDC credentials.
6. On npm, verify the published package versions and provenance. Install the registry packages in an empty directory and run a sample before announcing availability.

- [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)
- [npm provenance](https://docs.npmjs.com/generating-provenance-statements/)

## Verify a local archive before publishing

From the repository root, run:

```powershell
pnpm install --frozen-lockfile
pnpm --filter @leanloop/core build
pnpm --filter @leanloop/sdk build
pnpm --filter @leanloop/cli build
$releaseDir = Join-Path $env:TEMP ("leanloop-pack-" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $releaseDir
pnpm --dir packages/core pack --pack-destination $releaseDir
pnpm --dir packages/sdk-ts pack --pack-destination $releaseDir
pnpm --dir packages/cli pack --pack-destination $releaseDir
```

Install those three archives together in an empty directory. Import `@leanloop/sdk` and `@leanloop/core` in Node.js and run the CLI against `examples/traces/wasteful-agent.jsonl`. Check that each archive includes its `LICENSE`.

## Verify after publishing

Run these in a clean directory after all three releases are available on npm:

```powershell
npm install @leanloop/core @leanloop/sdk @leanloop/cli
node --input-type=module -e 'import { LeanLoopClient } from "@leanloop/sdk"; console.log(typeof LeanLoopClient)'
npx @leanloop/cli audit path/to/your-traces.jsonl --format table
```
