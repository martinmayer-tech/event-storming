---
title: "ADR 0224: Secret scanning with gitleaks, in CI and in Git hooks"
summary: "A CI job scans the whole history with the official gitleaks image, pinned by digest. Tracked pre-commit and pre-push hooks run the same scan, and pnpm install turns them on. The allowlist holds exact made-up values only. The setup matches the proximity repository."
status: "accepted"
component: "e2e"
version: "0.1.0"
---
# ADR-0224 - Secret scanning with gitleaks, in CI and in Git hooks

**Decided by:** human and agent. On 2026-12-31 the human asked for gitleaks in this repository and the proximity one, and in the Git hooks, so secrets never get pushed. The coordinator asked to match the proximity repository's setup. The agent copied it and adapted the paths.
**Date:** 2026-12-31

## Context

The repository had no secret scan and no Git hooks. `core.hooksPath` was unset, so turning on tracked hooks replaces nothing.

## Decision

- `.github/gitleaks.toml` extends the default rules. Its allowlist holds exact values only, with no path, file, or commit rules.
- The CI job **Secret scan** (`secrets`) checks out the full history and runs gitleaks over `HEAD`, with a limit of 5 minutes. It uses the official image `ghcr.io/gitleaks/gitleaks:v8.30.1`, pinned by digest, with no network. It runs on records-only pull requests too.
- `.githooks/pre-commit` scans the staged changes. `.githooks/pre-push` scans each commit that the remote lacks, and a new remote gets the whole history.
- `.githooks/secret-scan.sh` runs `gitleaks` from the `PATH`, or the image of CI if Docker runs. If neither can scan, it refuses, and it names `brew install gitleaks`.
- The root `prepare` script runs `git config core.hooksPath .githooks || true`, so `pnpm install` turns the hooks on. The `|| true` keeps Docker builds working, since they have no Git.
- `--no-verify` is the only bypass. CI still scans the history and fails.
- `secret-hooks.test.ts` runs the hooks in throwaway repositories with a fake gitleaks. It also checks that the hooks and CI use the same image.

## History scan

The first scan of all 344 commits, with the default rules, found 14 matches in 7 files. Each was a made-up value, so the allowlist holds them:

| Matches | File | What it is |
|---------|------|------------|
| 10 | Four agent tests in `src/canvas-web/test/` | Two agent tokens with a counting pattern |
| 2 | `src/sync-server/test/proximity.test.ts` and `fakeProximityService.ts` | The client secret of the fake proximity service, which names its own row |
| 2 | `docs/dependency-graph.md` | A sentence that says a test helper signs tokens |

With the allowlist, the history and the working tree hold no match.

## Alternatives

| Option | Why not |
|--------|---------|
| gitleaks-action | It needs a licence for an organisation's repository |
| A checksummed binary in CI | The proximity repository uses the image by digest. One pin serves both CI and the hooks |
| husky or lefthook | They add a dependency for two shell scripts |
| Allow whole test folders | A real token in a test would then pass |

## Consequences

- Each commit and push takes a few seconds for the scan. Without gitleaks or Docker, a person can't commit until they install one.
- A new made-up value that looks like a secret needs an exact line in the allowlist, with a comment.
