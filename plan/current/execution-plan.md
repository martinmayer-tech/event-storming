# Execution Plan - History delete merge

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000072-history-delete-merge
**Version:** 0.24.27
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-no-merge-into-delete.md](requirements/req-001-no-merge-into-delete.md) | An update never merges into a delete |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Delete entries rewritten by a later update | 0 | Recorder test |

## API Summary

No route change. `GET /history` returns the corrected entries.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/history` | Reads a history page | 0000072-history-delete-merge |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| History entry | sync-server | `action`, `at`, `excerpt` | A delete entry no longer takes merges |

## Component Interactions

```mermaid
flowchart LR
  Tx[Yjs transaction] --> Rec[History recorder]
  Rec -->|update after add or update| Merge[mergeLatest]
  Rec -->|update after delete| Append[append]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/history.test.ts` checks merges | U1 |
| Output change | `src/sync-server/test/history-wiring.test.ts` and `presence-history-api.test.ts` read entries. No delete-then-update case. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The test joins the existing file. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `57a6b72`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/history.ts` | dda1228 | U1 |
| `src/sync-server/test/history.test.ts` | dda1228 | U1 |
| `src/sync-server/component.yml` | 57a6b72 | U2 |
| `src/sync-server/docs/interface-contract.md` | 57a6b72 | U2 |
| `src/sync-server/docs/test-coverage.md` | 57a6b72 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Merge target (sync-server, REQ-001)

- A recorder test, then the action check.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/history.ts`, `src/sync-server/test/history.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No reader relies on an update folding into a delete. See A-001 in the risk register.
