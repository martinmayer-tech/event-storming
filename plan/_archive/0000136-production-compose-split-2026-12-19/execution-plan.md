# Execution Plan - Production Compose without development services

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000136-production-compose-split
**Version:** 0.24.88
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-production-compose-split.md](requirements/req-001-production-compose-split.md) | The production command starts no Keycloak and stops when a setting is missing. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Development defaults in the merged production result | 0 | Vitest |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/e2e/deploy/turn-production.test.ts` keeps its relay checks | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/e2e/deploy/production-compose.test.ts`, matched by the Vitest include | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `3afa8e4`.

| File | Commit read | Unit |
|------|-------------|------|
| `deploy/coturn/compose.production.yml` | 7ce3d17 | U1 |
| `src/e2e/deploy/production-compose.test.ts` | new | U1 |
| `README.md` | 3afa8e4 | U2 |
| `src/e2e/component.yml` | aabf41e | U2 |
| `src/e2e/docs/test-coverage.md` | aabf41e | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Production Compose without development services (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `deploy/coturn/compose.production.yml`, `src/e2e/deploy/production-compose.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `README.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Operators run a Compose release that knows `!reset`, 2.24 or later. See A-001 in the risk register.
