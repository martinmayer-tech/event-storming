# Execution Plan - Files for an OVHcloud server

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000151-ovhcloud-server
**Version:** 0.24.103
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-ovhcloud-server.md](requirements/req-001-ovhcloud-server.md) | A person gets a safe OVHcloud server from code. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Ports open besides SSH and the app | 0 | a run in an Ubuntu container |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | the **Terraform** job checks three folders | U1 |
| New test file | none | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `13b14db`.

| File | Commit read | Unit |
|------|-------------|------|
| `deploy/ovh/main.tf` | new | U1 |
| `deploy/ovh/variables.tf` | new | U1 |
| `deploy/ovh/tests/server.tftest.hcl` | new | U1 |
| `deploy/server/prepare.sh` | new | U1 |
| `src/e2e/deploy/server.test.ts` | cb1d908 | U1 |
| `.github/workflows/ci.yml` | 13b14db | U1 |
| `src/e2e/component.yml` | 13b14db | U2 |
| `README.md` | 13b14db | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Files for an OVHcloud server (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `deploy/ovh/main.tf`, `deploy/ovh/variables.tf`, `deploy/ovh/tests/server.tftest.hcl`, `deploy/server/prepare.sh`, `src/e2e/deploy/server.test.ts`, `.github/workflows/ci.yml` | 1 | The only code unit | none |
| U2 | U1 | `src/e2e/component.yml`, `README.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- OVHcloud accepts the order codes of its public price list through Terraform. See A-001 in the risk register.
