# Execution Plan - Encrypted backups in Azure Storage

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000150-azure-backup
**Version:** 0.24.102
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-azure-backup.md](requirements/req-001-azure-backup.md) | Each backup reaches Azure encrypted, and silence alerts a person. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Plain backup files that leave the server | 0 | offsite.test.ts |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | the **Terraform** job checks two folders | U1 |
| New test file | `src/e2e/deploy/offsite.test.ts` | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `4d8f7e9`.

| File | Commit read | Unit |
|------|-------------|------|
| `deploy/server/offsite.sh` | new | U1 |
| `deploy/server/offsite.Dockerfile` | new | U1 |
| `deploy/server/compose.server.yml` | 75484d8 | U1 |
| `deploy/server/setup.sh` | 75484d8 | U1 |
| `deploy/azure-backup/main.tf` | new | U1 |
| `deploy/rehearsal/compose.rehearsal.yml` | 75484d8 | U1 |
| `src/e2e/deploy/offsite.test.ts` | new | U1 |
| `src/e2e/rehearsal/public.rehearsal.ts` | 75484d8 | U1 |
| `src/e2e/rehearsal/stack.ts` | 75484d8 | U1 |
| `.github/workflows/ci.yml` | cb1d908 | U1 |
| `src/e2e/component.yml` | cb1d908 | U2 |
| `README.md` | cb1d908 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Encrypted backups in Azure Storage (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `deploy/server/offsite.sh`, `deploy/server/offsite.Dockerfile`, `deploy/server/compose.server.yml`, `deploy/server/setup.sh`, `deploy/azure-backup/main.tf`, `deploy/rehearsal/compose.rehearsal.yml`, `src/e2e/deploy/offsite.test.ts`, `src/e2e/rehearsal/public.rehearsal.ts`, `src/e2e/rehearsal/stack.ts`, `.github/workflows/ci.yml` | 1 | The only code unit | none |
| U2 | U1 | `src/e2e/component.yml`, `README.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A real Azure account accepts `rclone` with the certificate as Azurite accepts its test key. See A-001 in the risk register.
