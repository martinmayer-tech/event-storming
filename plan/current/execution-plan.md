# Execution Plan - Memory invite order

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000094-memory-invite-order
**Version:** 0.24.49
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-memory-invite-order.md](requirements/req-001-memory-invite-order.md) | Both stores list a re-invite last |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Invite lists that differ between the stores | 0 | Contract test and probe |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/members` | Lists invites by invite time with either store | 0000094-memory-invite-order |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Invite | sync-server | `email`, `invitedAt` | listed by invite time |

## Component Interactions

```mermaid
flowchart LR
  Owner -->|PUT invite| Route[invite route]
  Route --> Store[access store]
  Store -->|delete, then set| Map[memory invites]
  Owner -->|GET members| List[listAccess]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found. `access.test.ts:125` checks one re-invited email, so its order cannot change. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `8771108`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/access.ts` | 3e51f5f | U1 |
| `src/sync-server/test/access.test.ts` | 3e51f5f | U1 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Move a re-invite to the end (sync-server, REQ-001)

- A contract test on both stores, then the memory store change.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/access.ts`, `src/sync-server/test/access.test.ts` | 1 | The only code unit | test database |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/agent-api.md`, `docs/api-index.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.
- U1 runs its database test only after the baseline ends, since both use the test database.

## Assumptions

- No client relies on the memory order. See A-001 in the risk register.
