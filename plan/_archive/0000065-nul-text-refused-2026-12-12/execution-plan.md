# Execution Plan - NUL text in stored records

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000065-nul-text-refused
**Version:** 0.24.20
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-nul-history-excerpt.md](requirements/req-001-nul-history-excerpt.md) | History records a sticky whose text holds U+0000 |
| [req-002-nul-progress-body.md](requirements/req-002-nul-progress-body.md) | A progress body with U+0000 gets 400 `invalid-body` |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | History writes lost to U+0000 | 0 | Unit test and the PostgreSQL store test |
| NFR-002 | Correctness | Progress bodies that reach a 500 through U+0000 | 0 | Route test |

## API Summary

No route change. `openapi.yaml` states the excerpt swap and the NUL refusal.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/history` | Read history entries | 0000065-nul-text-refused |
| PUT | `/api/v1/canvases/{canvasId}/tutorial-progress` | Store progress | 0000065-nul-text-refused |

## Data Model Summary

No schema change. Excerpts that held U+0000 now store with U+FFFD.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| History entry | sync-server | `excerpt` | One per sticky change |
| Tutorial progress | sync-server | `record` | One per canvas and subject |

## Component Interactions

```mermaid
flowchart LR
  Doc[Sticky document] -->|excerptOf| Hist[canvas_history]
  Client[PUT tutorial-progress] -->|isProgressRecord| Prog[tutorial_progress]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/history.test.ts` checks `excerptOf` | U1 |
| Behaviour change | `src/sync-server/test/history-store.test.ts` checks the PostgreSQL store | U1 |
| Behaviour change | `src/sync-server/test/tutorial-progress-api.test.ts` checks the route bodies | U2 |
| Output change | `src/sync-server/test/tutorial-progress-store.test.ts` and `storage-error.test.ts` store valid records. No change. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing files. | U1, U2 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `994b767`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/history.ts` | e235f3a | U1 |
| `src/sync-server/test/history.test.ts` | 723a004 | U1 |
| `src/sync-server/test/history-store.test.ts` | e235f3a | U1 |
| `src/sync-server/src/tutorialProgress.ts` | e235f3a | U2 |
| `src/sync-server/test/tutorial-progress-api.test.ts` | 868982f | U2 |
| `src/sync-server/docs/openapi.yaml` | 994b767 | U3 |
| `src/sync-server/component.yml` | 994b767 | U3 |
| `src/sync-server/docs/interface-contract.md` | c62ddc9 | U3 |
| `src/sync-server/docs/test-coverage.md` | 994b767 | U3 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - NUL history excerpt (sync-server, REQ-001)

- An `excerptOf` test and a PostgreSQL store test with U+0000, then the swap.

### U2 - NUL progress body (sync-server, REQ-002)

- A route test for 400 `invalid-body`, then the check.

### U3 - Living docs

- The manifest, contract, coverage, `openapi.yaml`, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/history.ts`, `src/sync-server/test/history.test.ts`, `src/sync-server/test/history-store.test.ts` | 1 | none | test database |
| U2 | none | `src/sync-server/src/tutorialProgress.ts`, `src/sync-server/test/tutorial-progress-api.test.ts` | 1 | none | none |
| U3 | U1, U2 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 and U2 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Readers accept U+FFFD in an excerpt. See A-001 in the risk register.
