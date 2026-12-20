# Execution Plan - Terraform for an AWS server

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000149-aws-terraform
**Version:** 0.24.101
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-aws-terraform.md](requirements/req-001-aws-terraform.md) | One command creates a server that suits the app. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Public ports that the app does not need | 0 | server.test.ts |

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

Read from `origin/main` at `75484d8`.

| File | Commit read | Unit |
|------|-------------|------|
| `deploy/aws/main.tf` | new | U1 |
| `deploy/aws/variables.tf` | new | U1 |
| `deploy/aws/first-boot.sh` | new | U1 |
| `deploy/aws/tests/server.tftest.hcl` | new | U1 |
| `src/e2e/deploy/server.test.ts` | 75484d8 | U1 |
| `.github/workflows/ci.yml` | fa62049 | U1 |
| `src/e2e/component.yml` | 75484d8 | U2 |
| `README.md` | 75484d8 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Terraform for an AWS server (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `deploy/aws/main.tf`, `deploy/aws/variables.tf`, `deploy/aws/first-boot.sh`, `deploy/aws/tests/server.tftest.hcl`, `src/e2e/deploy/server.test.ts`, `.github/workflows/ci.yml` | 1 | The only code unit | none |
| U2 | U1 | `src/e2e/component.yml`, `README.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Lightsail in London offers the bundle `medium_3_0` and the image `ubuntu_24_04`. See A-001 in the risk register.
