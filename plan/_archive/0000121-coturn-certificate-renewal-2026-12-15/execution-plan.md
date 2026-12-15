# Execution Plan - coturn certificate renewal

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000121-coturn-certificate-renewal
**Version:** 0.24.73
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-coturn-certificate-renewal.md](requirements/req-001-coturn-certificate-renewal.md) | coturn serves a renewed certificate with no restart |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Availability | Live calls dropped by a renewal | 0 | Live probe |
| NFR-002 | Operability | Time from a file change to the reload signal | 60 s at most | File test and live probe |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Issuer[Operator certificate issuer] --> Dir[TURN_TLS_DIR]
  Dir --> Reload[coturn-cert-reload]
  Reload -->|hash changed: SIGUSR2| Coturn[coturn]
  Dir --> Coturn
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | U1 adds `src/e2e/deploy/coturn-cert-reload.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `8d36c87`.

| File | Commit read | Unit |
|------|-------------|------|
| `deploy/coturn/compose.production.yml` | fd63568 | U1 |
| `src/e2e/deploy/coturn-cert-reload.test.ts` | new | U1 |
| `src/e2e/docs/test-coverage.md` | 19c41ff | U1 |
| `src/e2e/component.yml` | 19c41ff | U2 |
| `README.md` | 24604fb | U2 |
| `docs/architecture-overview.md` | 36ce852 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Reload service (e2e and deploy, REQ-001)

- The file test, the reload service, and the coverage count.

### U2 - Living docs

- The README renewal step, the manifest, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `deploy/coturn/compose.production.yml`, `src/e2e/deploy/coturn-cert-reload.test.ts`, `src/e2e/docs/test-coverage.md` | 1 | The only code unit | none |
| U2 | U1 | `src/e2e/component.yml`, `README.md`, `docs/architecture-overview.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The issuer replaces both files in `TURN_TLS_DIR`. See A-001 in the risk register.
