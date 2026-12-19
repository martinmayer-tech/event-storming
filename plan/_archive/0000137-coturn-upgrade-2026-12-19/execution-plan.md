# Execution Plan - Supported coturn release and relay limits

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000137-coturn-upgrade
**Version:** 0.24.89
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-coturn-upgrade.md](requirements/req-001-coturn-upgrade.md) | coturn 4.19.2 runs with a full peer blocklist and relay quotas. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Relays that one person holds | at most 12 | A probe with `turnutils_uclient` |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/e2e/deploy/turn-production.test.ts` expects the full blocklist and the quotas | U1 |
| Output change | `src/e2e/auth/realm.test.ts`, `src/e2e/deploy/coturn-cert-reload.test.ts`, and `src/sync-server/test/ice-servers.test.ts` name the image | U1 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `1c82e67`.

| File | Commit read | Unit |
|------|-------------|------|
| `docker-compose.yml` | fd63568 | U1 |
| `deploy/coturn/compose.production.yml` | 1c82e67 | U1 |
| `src/e2e/deploy/turn-production.test.ts` | 23f361c | U1 |
| `src/e2e/deploy/coturn-start.test.ts` | fd63568 | U1 |
| `src/e2e/deploy/coturn-cert-reload.test.ts` | 7ce3d17 | U1 |
| `src/e2e/auth/realm.test.ts` | b6fa8f4 | U1 |
| `src/sync-server/test/ice-servers.test.ts` | b6fa8f4 | U1 |
| `src/e2e/component.yml` | 1c82e67 | U2 |
| `docs/architecture-overview.md` | 1c82e67 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Supported coturn release and relay limits (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `docker-compose.yml`, `deploy/coturn/compose.production.yml`, `src/e2e/deploy/turn-production.test.ts`, `src/e2e/deploy/coturn-start.test.ts`, `src/e2e/deploy/coturn-cert-reload.test.ts`, `src/e2e/auth/realm.test.ts`, `src/sync-server/test/ice-servers.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/e2e/component.yml`, `docs/architecture-overview.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A browser opens one relay per TURN URL for each voice link. See A-001 in the risk register.
