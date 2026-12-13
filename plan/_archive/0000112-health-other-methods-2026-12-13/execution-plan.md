# Execution Plan - Health other methods

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000112-health-other-methods
**Version:** 0.24.67
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-health-other-methods.md](requirements/req-001-health-other-methods.md) | Other methods on `/health` get 404 `not-found` |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Methods on `/health` other than GET that get 200 | 0 | Server test |

## API Summary

No route change. Other methods on `/health` answer 404 `not-found`.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Client[HTTP client] --> Health[health handler]
  Health -->|GET| OK[200 status ok]
  Health -->|other method| NotFound[404 not-found]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found. `test/api.test.ts:489` and `test/sync-server.test.ts:163` use GET only. | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. U1 adds a test to `src/sync-server/test/sync-server.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `5b6d862`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/index.ts` | 657ca6f | U1 |
| `src/sync-server/test/sync-server.test.ts` | f4f1bef | U1 |
| `src/sync-server/docs/test-coverage.md` | 5b6d862 | U1 |
| `src/sync-server/docs/interface-contract.md` | 807107f | U2 |
| `src/sync-server/component.yml` | 807107f | U2 |
| `docs/api-index.md` | 807107f | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Answer other methods with 404 (sync-server, REQ-001)

- The server test, the handler change, and the coverage count.

### U2 - Living docs

- The contract, the manifest, the API index, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/index.ts`, `src/sync-server/test/sync-server.test.ts`, `src/sync-server/docs/test-coverage.md` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/docs/interface-contract.md`, `src/sync-server/component.yml`, `docs/api-index.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No health probe sends HEAD or OPTIONS to `/health`. See A-001 in the risk register.
