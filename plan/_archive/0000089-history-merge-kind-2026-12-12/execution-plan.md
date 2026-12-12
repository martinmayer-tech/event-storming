# Execution Plan - History merge kind

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000089-history-merge-kind
**Version:** 0.24.44
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-history-merge-kind.md](requirements/req-001-history-merge-kind.md) | A merged entry takes the later kind |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Merged entries whose kind differs from the sticky after the merged change | 0 | Recorder and store tests, probe |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/history` | Reads entries with the merged kind | 0000089-history-merge-kind |

## Data Model Summary

No schema change. The merge writes the existing `sticky_kind` column.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| History entry | sync-server | `at`, `sticky_kind`, `excerpt` | one per merged edit burst |

## Component Interactions

```mermaid
flowchart LR
  Rec[History recorder] -->|time, kind, excerpt| Merge[mergeLatest]
  Merge --> Mem[Memory store]
  Merge --> Pg[(canvas_history)]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/history.test.ts:350` and `src/sync-server/test/history-store.test.ts:186` and `:201` call `mergeLatest`. Each moves to the change object. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | `src/sync-server/test/history-bounded.test.ts:42` wraps `mergeLatest`. It moves to the change object. | U1 |

## Branch-point reads

Read from `origin/main` at `021489e`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/history.ts` | 8f22633 | U1 |
| `src/sync-server/test/history.test.ts` | 8f22633 | U1 |
| `src/sync-server/test/history-store.test.ts` | dda1228 | U1 |
| `src/sync-server/test/history-bounded.test.ts` | a7d9582 | U1 |
| `src/sync-server/component.yml` | f4f1bef | U2 |
| `src/sync-server/docs/interface-contract.md` | f4f1bef | U2 |
| `src/sync-server/docs/test-coverage.md` | f4f1bef | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Merge the kind (sync-server, REQ-001)

- Recorder and store tests, then the change object in both stores and the recorder.

### U2 - Living docs

- The manifest, contract, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/history.ts`, `src/sync-server/test/history.test.ts`, `src/sync-server/test/history-store.test.ts`, `src/sync-server/test/history-bounded.test.ts` | 1 | The only code unit | test database |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/api-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No reader relies on the first kind of a merged entry. See A-001 in the risk register.
