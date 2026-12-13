# Execution Plan - Main config check order

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000099-main-config-check-order
**Version:** 0.24.54
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-main-config-check-order.md](requirements/req-001-main-config-check-order.md) | The server checks `DATABASE_URL` before TURN |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Start-up checks out of contract order | 0 | Process test and probe |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Issuer[OIDC_ISSUER] --> Origins[ALLOWED_ORIGINS]
  Origins --> Storage[DATABASE_URL]
  Storage --> Turn[TURN settings]
  Turn --> Start[createSyncServer]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/main.test.ts:78` sets `SYNC_STORAGE=memory`, so it still reaches the TURN check. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `3b62df1`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/main.ts` | b6fa8f4 | U1 |
| `src/sync-server/test/main.test.ts` | b6fa8f4 | U1 |
| `src/sync-server/component.yml` | 3b62df1 | U2 |
| `src/sync-server/docs/interface-contract.md` | 3b62df1 | U2 |
| `src/sync-server/docs/test-coverage.md` | 3b62df1 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Check storage before TURN (sync-server, REQ-001)

- A two-fault start test, then the order change.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/main.ts`, `src/sync-server/test/main.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/api-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No deploy script relies on the TURN check coming first. See A-001 in the risk register.
