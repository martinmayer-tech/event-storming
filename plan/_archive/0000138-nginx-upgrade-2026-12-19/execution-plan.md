# Execution Plan - Supported nginx release

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000138-nginx-upgrade
**Version:** 0.24.90
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-nginx-upgrade.md](requirements/req-001-nginx-upgrade.md) | The page image runs nginx 1.30.9. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | nginx branches without fixes in the page image | 0 | Vitest and a probe of the image |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/canvas-web/test/page-image.test.ts`, matched by the Vitest include | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `a1a6d5a`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/Dockerfile` | d006896 | U1 |
| `src/canvas-web/test/page-image.test.ts` | new | U1 |
| `src/canvas-web/component.yml` | 3afa8e4 | U2 |
| `src/canvas-web/docs/dependencies.md` | b395882 | U2 |
| `src/canvas-web/docs/test-coverage.md` | 3afa8e4 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Supported nginx release (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/Dockerfile`, `src/canvas-web/test/page-image.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/canvas-web/component.yml`, `src/canvas-web/docs/dependencies.md`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The stable branch suits a static page better than mainline. See A-001 in the risk register.
