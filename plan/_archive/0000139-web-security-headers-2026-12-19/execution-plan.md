# Execution Plan - Browser security headers

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000139-web-security-headers
**Version:** 0.24.91
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-web-security-headers.md](requirements/req-001-web-security-headers.md) | The page sends a Content Security Policy and three more headers. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Blocked requests during normal use | 0 | Playwright in three engines |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/e2e/playwright.config.ts` serves the built page, so every browser spec runs under the policy | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | `.github/workflows/ci.yml`, the Compose job checks the header | U2 |
| New test file | `src/canvas-web/test/security-headers.test.ts` and `src/e2e/tests/security-headers.spec.ts` | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `1f16689`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/securityHeaders.ts` | new | U1 |
| `src/canvas-web/test/security-headers.test.ts` | new | U1 |
| `src/canvas-web/Dockerfile` | 1f16689 | U1 |
| `src/canvas-web/nginx.conf` | 88ba374 | U1 |
| `src/canvas-web/vite.config.ts` | 88ba374 | U1 |
| `src/canvas-web/src/StickyScene.tsx` | 78e4c0a | U1 |
| `src/e2e/playwright.config.ts` | 6dd0c33 | U1 |
| `src/e2e/tests/security-headers.spec.ts` | new | U1 |
| `.github/workflows/ci.yml` | 6dd0c33 | U2 |
| `README.md` | a1a6d5a | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Browser security headers (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/securityHeaders.ts`, `src/canvas-web/test/security-headers.test.ts`, `src/canvas-web/Dockerfile`, `src/canvas-web/nginx.conf`, `src/canvas-web/vite.config.ts`, `src/canvas-web/src/StickyScene.tsx`, `src/e2e/playwright.config.ts`, `src/e2e/tests/security-headers.spec.ts` | 1 | The only code unit | none |
| U2 | U1 | `.github/workflows/ci.yml`, `README.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The identity provider serves all its endpoints from the origin of its issuer. See A-001 in the risk register.
