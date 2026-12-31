# Execution Plan - Safe server operations

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000226-sre-safe-ops
**Version:** e2e 0.56.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-update-rollback.md](requirements/req-001-update-rollback.md) | `update.sh` updates and rolls back on a failed check. |
| [req-002-timed-rebuild.md](requirements/req-002-timed-rebuild.md) | `rebuild.sh` brings a new server back within the target. |
| [req-003-hourly-backups.md](requirements/req-003-hourly-backups.md) | Backups run and drill every hour, with tiered retention. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Availability | Time of `rebuild.sh` from cold images | at most 20 minutes | the CI rehearsal prints and checks the seconds |
| NFR-002 | Availability | Recovery time of a lost server | at most 60 minutes | the budget of ADR-0227 |
| NFR-003 | Durability | Board changes lost on the server | at most 60 minutes | the backup interval, in the unit tests |
| NFR-004 | Security | Settings values in script output | 0 | the unit tests compare output with the test secrets |

## API Summary

No route change. `update.sh` and `rebuild.sh` read `GET /api/v1/version` inside the sync server.

## Data Model Summary

No schema change. The backup folder holds more files under the new retention.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Output change | `src/e2e/deploy/drill.test.ts` checks the retention and the loop of `backup.sh` | U3 |
| Output change | `src/e2e/deploy/offsite.test.ts` checks the age limit of the heartbeat | U3 |
| Path move | none found | none |
| Workflow job or step edit | `src/e2e/repo/ci-limits.test.ts` lists each job's time limit | U4 |
| New test file | `src/e2e/deploy/update.test.ts`, `src/e2e/deploy/rebuild.test.ts`, `src/e2e/rehearsal/ops.rehearsal.ts` | U1, U2, U4 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `8fab53c0`.

| File | Commit read | Unit |
|------|-------------|------|
| `deploy/server/update.sh` | new | U1 |
| `src/e2e/deploy/update.test.ts` | new | U1 |
| `deploy/server/offsite.sh` | 6b8be3a3 | U1 |
| `deploy/server/rebuild.sh` | new | U2 |
| `src/e2e/deploy/rebuild.test.ts` | new | U2 |
| `deploy/server/backup.sh` | 4f77ad94 | U3 |
| `deploy/server/compose.server.yml` | 826e8053 | U3 |
| `src/e2e/deploy/drill.test.ts` | 4f77ad94 | U3 |
| `src/e2e/deploy/offsite.test.ts` | 6b8be3a3 | U3 |
| `plan/north-star.md` | 41ef21d6 | U3 |
| `src/e2e/rehearsal/ops.rehearsal.ts` | new | U4 |
| `src/e2e/rehearsal/stack.ts` | 862b47ec | U4 |
| `src/e2e/package.json` | 862b47ec | U4 |
| `package.json` | 41ef21d6 | U4 |
| `.github/workflows/ci.yml` | 2cd86bf1 | U4 |
| `src/e2e/repo/ci-limits.test.ts` | 2cd86bf1 | U4 |
| `deploy/server/README.md` | beccb31c | U5 |
| `deploy/azure-backup/README.md` | 4f77ad94 | U5 |
| `src/e2e/component.yml` | 41ef21d6 | U5 |
| `src/e2e/docs/test-coverage.md` | 41ef21d6 | U5 |
| `docs/decisions-index.md` | 41ef21d6 | U5 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Update with rollback (REQ-001)

- `update.test.ts` with stand-ins for git, docker, and the scripts, then `update.sh` and `offsite.sh check`.

### U2 - Timed rebuild (REQ-002)

- `rebuild.test.ts` with stand-ins, then `rebuild.sh`.

### U3 - Hourly backups (REQ-003)

- The drill and offsite tests, then `backup.sh`, `offsite.sh`, the compose settings, and the north-star limit.

### U4 - Rehearsal and CI job (REQ-001 AC-1 and AC-2, REQ-002 AC-2)

- `ops.rehearsal.ts`, `pnpm rehearse:ops`, and the CI job "Update and rebuild rehearsal".

### U5 - Living docs

- The guides, the manifest, the test coverage, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `deploy/server/update.sh`, `deploy/server/offsite.sh`, `src/e2e/deploy/update.test.ts` | 1 | One agent writes the scripts, which share `offsite.sh` and the stand-in style | none |
| U2 | U1 | `deploy/server/rebuild.sh`, `src/e2e/deploy/rebuild.test.ts` | 2 | Uses `offsite.sh check` from U1 | none |
| U3 | U1 | `deploy/server/backup.sh`, `deploy/server/compose.server.yml`, `src/e2e/deploy/drill.test.ts`, `src/e2e/deploy/offsite.test.ts`, `plan/north-star.md` | 2 | none | none |
| U4 | U2, U3 | `src/e2e/rehearsal/ops.rehearsal.ts`, `src/e2e/rehearsal/stack.ts`, `src/e2e/package.json`, `package.json`, `.github/workflows/ci.yml`, `src/e2e/repo/ci-limits.test.ts` | 3 | Runs the scripts of U1 to U3 | Docker project `es-rehearsal`, port 8543 |
| U5 | U4 | `deploy/server/README.md`, `deploy/azure-backup/README.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md`, `docs/decisions-index.md` (living docs unit) | 4 | Describes what U1 to U4 built | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- An old version starts on a schema that a newer version extended. See A-001 in the risk register.
