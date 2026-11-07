# NPM Publishing Guide

Publishing LeanLoop packages to npm.

## Prerequisites

1. **NPM Account**: Create account at https://npmjs.com
2. **Access Token**: Generate at https://npmjs.com/settings/~/tokens
3. **2FA Enabled**: Recommended for security
4. **Organization**: `leanloop` organization created

## Packages to Publish

- `leanloop` - CLI tool
- `@leanloop/sdk` - TypeScript SDK
- `@leanloop/core` - Core types and utilities

## Versioning

Follow Semantic Versioning (SemVer):
- **0.1.0** → Initial release (beta)
- **0.x.y** → Pre-1.0 (breaking changes allowed)
- **1.0.0** → Stable release (semver strict)

## Pre-Publication Checklist

- [ ] All tests passing: `pnpm test`
- [ ] All types checking: `pnpm typecheck`
- [ ] All lint passing: `pnpm lint`
- [ ] README.md up to date
- [ ] CHANGELOG.md updated with version notes
- [ ] Version bumped in package.json
- [ ] No uncommitted changes: `git status`

## Publishing Steps

### 1. Setup

```bash
# Set NPM token (one-time)
npm config set //registry.npmjs.org/:_authToken $NPM_TOKEN

# Or for GitHub Actions:
export NPM_TOKEN=<your-token>
```

### 2. Build All Packages

```bash
pnpm build
```

### 3. Publish CLI Tool

```bash
cd packages/cli
npm publish

# With confirmation:
npm publish --dry-run  # Test without publishing
npm publish            # Actual publish
```

### 4. Publish SDK

```bash
cd packages/sdk-ts
npm publish
```

### 5. Publish Core

```bash
cd packages/core
npm publish
```

### 6. Verify

```bash
npm view leanloop
npm view @leanloop/sdk
npm view @leanloop/core
```

## Provenance

Each package includes **provenance attestation** linking to the exact git commit:

```bash
npm view leanloop provenance
```

This lets users verify:
- Which git commit produced the package
- GitHub Actions workflow that built it
- Build reproducibility

## Release Checklist (Manual)

1. **Create release branch**
   ```bash
   git checkout -b release/v0.1.0
   ```

2. **Bump versions**
   ```bash
   pnpm version --workspaces 0.1.0
   ```

3. **Update CHANGELOG**
   ```markdown
   ## [0.1.0] - 2026-11-08
   
   ### Added
   - Initial release
   - CLI audit tool
   - TypeScript SDK
   - 8 waste detectors
   
   ### Features
   - Multi-tenant support
   - OTLP integration
   - Stripe billing
   ```

4. **Commit and tag**
   ```bash
   git commit -m "release: v0.1.0"
   git tag -a v0.1.0 -m "Release v0.1.0"
   git push origin release/v0.1.0
   git push origin v0.1.0
   ```

5. **Create GitHub release**
   ```bash
   gh release create v0.1.0 --generate-notes
   ```

6. **Publish to npm**
   ```bash
   pnpm publish --workspaces
   ```

7. **Merge to main**
   ```bash
   git checkout main
   git pull origin release/v0.1.0
   git push origin main
   ```

## CI/CD Publishing (GitHub Actions)

LeanLoop can auto-publish on git tags. Add to `.github/workflows/publish.yml`:

```yaml
name: Publish to NPM

on:
  push:
    tags:
      - 'v*'

jobs:
  publish:
    runs-on: ubuntu-latest
    permissions:
      id-token: write
      contents: read
    steps:
      - uses: actions/checkout@v4
      
      - uses: pnpm/action-setup@v2
        with:
          version: 9
      
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          registry-url: 'https://registry.npmjs.org'
          cache: 'pnpm'
      
      - run: pnpm install
      - run: pnpm build
      - run: pnpm test
      
      - run: pnpm publish --workspaces
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

## Troubleshooting

### "Package name already exists"
- Check npm: `npm view <name>`
- Choose different name or contact npm support

### "Unauthorized"
- Check token: `npm config get //registry.npmjs.org/:_authToken`
- Regenerate token and try again
- Ensure token has "Publish" permission

### "Invalid semver"
- Fix version in package.json: `"version": "0.1.0"`
- Must follow: `MAJOR.MINOR.PATCH`

### "Provenance build failed"
- Ensure git is clean: `git status`
- Ensure no local changes: `git diff`
- Tag must match version: tag `v0.1.0` for version `0.1.0`

## Post-Publishing

1. **Verify installation**
   ```bash
   npm install -g leanloop
   leanloop --version
   ```

2. **Test imports**
   ```bash
   npm install @leanloop/sdk
   node -e "require('@leanloop/sdk')"
   ```

3. **Update docs**
   - Update website: leanloop.dev
   - Update README with install instructions
   - Tweet/announce release

4. **Monitor**
   - Check npm page for downloads
   - Monitor GitHub issues
   - Respond to user feedback quickly

## Rollback

If a bad version is published:

```bash
# Unpublish (within 72 hours of publish)
npm unpublish leanloop@0.1.0

# Or deprecate (keeps history)
npm deprecate leanloop@0.1.0 "Use 0.2.0 instead"

# Publish fix
npm publish
```

## Maintenance

- **Check for security issues**: `npm audit`
- **Update dependencies**: `npm outdated`
- **Monitor download stats**: npm dashboard
- **Release schedule**: Monthly minor versions, hotfix as needed

## Links

- NPM: https://npmjs.com
- Provenance: https://docs.npmjs.com/provenance
- Semver: https://semver.org
- Changelog format: https://keepachangelog.com
