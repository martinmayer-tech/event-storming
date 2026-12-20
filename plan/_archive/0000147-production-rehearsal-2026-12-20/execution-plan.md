# Execution Plan - Production rehearsal

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000147-production-rehearsal
**Version:** 0.24.99
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-production-rehearsal.md](requirements/req-001-production-rehearsal.md) | One command proves the production stack on one machine. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Audio packets that each browser receives through the relay | more than 100 | public.rehearsal.ts |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `0d66197`.

| File | Commit read | Unit |
|------|-------------|------|
| `deploy/coturn/compose.production.yml` | 2141b19 | U1 |
| `deploy/rehearsal/compose.rehearsal.yml` | new | U1 |
| `deploy/rehearsal/nginx.conf` | new | U1 |
| `src/e2e/rehearsal/stack.ts` | new | U1 |
| `src/e2e/rehearsal/public.rehearsal.ts` | new | U1 |
| `.github/workflows/ci.yml` | 2141b19 | U1 |
| `src/e2e/component.yml` | 0d66197 | U2 |
| `README.md` | 0d66197 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Production rehearsal (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `deploy/coturn/compose.production.yml`, `deploy/rehearsal/compose.rehearsal.yml`, `deploy/rehearsal/nginx.conf`, `src/e2e/rehearsal/stack.ts`, `src/e2e/rehearsal/public.rehearsal.ts`, `.github/workflows/ci.yml` | 1 | The only code unit | none |
| U2 | U1 | `src/e2e/component.yml`, `README.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The coturn image keeps expanding `$(...)` in its arguments. See A-001 in the risk register.
