# Execution Plan - Deployment files for one server

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000148-server-deployment
**Version:** 0.24.100
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-server-deployment.md](requirements/req-001-server-deployment.md) | One server runs the whole app for remote people. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Databases that a restore brings back | both | public.rehearsal.ts |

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

Read from `origin/main` at `8ce7d91`.

| File | Commit read | Unit |
|------|-------------|------|
| `deploy/server/compose.server.yml` | new | U1 |
| `deploy/server/setup.sh` | new | U1 |
| `src/e2e/deploy/server.test.ts` | new | U1 |
| `src/e2e/rehearsal/stack.ts` | fa62049 | U1 |
| `src/e2e/rehearsal/public.rehearsal.ts` | fa62049 | U1 |
| `src/e2e/component.yml` | fa62049 | U2 |
| `README.md` | fa62049 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Deployment files for one server (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `deploy/server/compose.server.yml`, `deploy/server/setup.sh`, `src/e2e/deploy/server.test.ts`, `src/e2e/rehearsal/stack.ts`, `src/e2e/rehearsal/public.rehearsal.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/e2e/component.yml`, `README.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Docker Compose 2.24 or later runs on the server. See A-001 in the risk register.
