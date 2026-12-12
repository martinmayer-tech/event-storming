# Execution Plan - Tutorial progress on the sync server

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000032-tutorial-progress-sync
**Version:** 0.23.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-server-progress.md](requirements/req-001-server-progress.md) | The page start pulls the server record, and each save pushes to the server |
| [req-002-progress-routes.md](requirements/req-002-progress-routes.md) | The sync server stores one record per subject and canvas behind two routes |
| [req-003-local-fallback.md](requirements/req-003-local-fallback.md) | A failed or slow server call leaves the browser copy in charge |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Size | Largest stored record | 256 KiB, then 400 `body-too-large` | REQ-002 AC-2 integration test |
| NFR-002 | Performance | Longest wait for the server record at page start | 2 s | REQ-003 AC-1 unit test with fake timers |
| NFR-003 | Security | Records a caller can read or write | its own subject's only | REQ-002 AC-1 integration test |

## API Summary

Two additive routes on the sync server.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | `/api/v1/canvases/{canvasId}/tutorial-progress` | The caller's record with 200, or 204 with none | 0000032-tutorial-progress-sync |
| PUT | `/api/v1/canvases/{canvasId}/tutorial-progress` | Stores the caller's record and answers 204 | 0000032-tutorial-progress-sync |

## Data Model Summary

Migration 005 adds one table (M-008, ADR-0045).

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| `tutorial_progress` | sync-server | `canvas_id`, `subject`, `record`, `updated_at` | One per subject and canvas. Deleting the canvas deletes it. |
| Tutorial progress, localStorage | canvas-web | `version` 3, `stepId`, `start`, `events`, `heard` | The browser copy. The page start replaces it with the server record. |

## Component Interactions

```mermaid
flowchart LR
  Main[main.tsx] -- "pull beside openCanvas" --> Client[tutorialProgressApi.ts]
  Client -- "GET, PUT" --> Route[canvasApi.ts]
  Route --> Store[tutorialProgress.ts store]
  Store --> Table[(tutorial_progress)]
  Panel[TutorialPanel] -- "save" --> Synced[synced store]
  Synced -- "localStorage" --> Local[browser copy]
  Synced -- "one call at a time" --> Client
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Route table change | `src/sync-server/test/canvas-api.test.ts:672` and `:705` check each route against `openapi.yaml` and `docs/agent-api.md` | U2, U5 |
| Schema change: migration 005 | `src/sync-server/test/storage.test.ts:108`, `:116`, and `:131` list the applied migrations. `src/sync-server/test/pg.ts:21` drops the tables in order (found in P2). | U1 |
| Public interface change: new exports in `tutorialProgress.ts` | `src/canvas-web/test/tutorial-progress.test.ts`, `tutorial-panel.test.tsx`, and `history-panel.test.tsx` import the store. Additive exports break none. | U3 |
| Output change: `docs/agent-api.md` gains two rows | `src/agent-mcp/test/docs.test.ts:64` checks named routes against `openapi.yaml` | U5 |
| Output change: the tutorial resumes in a second browser | `src/e2e/tests/tutorial.spec.ts` gains one test | U4 |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | `src/sync-server/test/tutorial-progress-store.test.ts`, `src/sync-server/test/tutorial-progress-api.test.ts`, `src/canvas-web/test/tutorial-progress-sync.test.ts` | U1, U2, U3 |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `d02037c`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/migrations/005_tutorial_progress.sql` | new | U1 |
| `src/sync-server/src/tutorialProgress.ts` | new | U1 |
| `src/sync-server/test/tutorial-progress-store.test.ts` | new | U1 |
| `src/sync-server/test/storage.test.ts` | 723a004 | U1 |
| `src/sync-server/test/pg.ts` | 723a004 | U1 (found in P2) |
| `src/sync-server/src/canvasApi.ts` | b6fa8f4 | U2 |
| `src/sync-server/src/index.ts` | b6fa8f4 | U2 |
| `src/sync-server/docs/openapi.yaml` | b6fa8f4 | U2 |
| `src/sync-server/test/tutorial-progress-api.test.ts` | new | U2 |
| `src/canvas-web/src/tutorialProgressApi.ts` | new | U3 |
| `src/canvas-web/src/tutorialProgress.ts` | d02037c | U3 |
| `src/canvas-web/src/main.tsx` | bc7de23 | U3 |
| `src/canvas-web/test/tutorial-progress-sync.test.ts` | new | U3 |
| `src/e2e/tests/tutorial.spec.ts` | d02037c | U4 |
| `docs/agent-api.md` | b6fa8f4 | U2 |
| `src/sync-server/component.yml` | b6fa8f4 | U5 |
| `src/sync-server/docs/data-contract.md` | b6fa8f4 | U5 |
| `src/sync-server/docs/interface-contract.md` | b6fa8f4 | U5 |
| `src/sync-server/docs/test-coverage.md` | b6fa8f4 | U5 |
| `src/canvas-web/component.yml` | d02037c | U5 |
| `src/canvas-web/docs/interface-contract.md` | d02037c | U5 |
| `src/canvas-web/docs/data-contract.md` | d02037c | U5 |
| `src/canvas-web/docs/test-coverage.md` | d02037c | U5 |
| `src/e2e/component.yml` | d02037c | U5 |
| `src/e2e/docs/test-coverage.md` | d02037c | U5 |
| `docs/decisions-index.md` | d02037c | U5 |
| `docs/architecture-overview.md` | d02037c | U5 |
| `README.md` | d02037c | U5 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Table and stores (sync-server, REQ-002 AC-3)

- `migrations/005_tutorial_progress.sql`, and `src/tutorialProgress.ts` with the record check and both stores.
- `test/tutorial-progress-store.test.ts` covers the check, the memory store, and the Postgres upsert and cascade.
- `test/storage.test.ts` lists migration 005.

### U2 - Routes (sync-server, REQ-002 AC-1, AC-2)

- `src/canvasApi.ts` gains both routes. `src/index.ts` builds the store. `docs/openapi.yaml` gains both operations.
- `test/tutorial-progress-api.test.ts` covers the round trip, the isolation, and the refusals.

### U3 - Client, pull, and push (canvas-web, REQ-001 AC-1, AC-2, REQ-003)

- `src/tutorialProgressApi.ts`, the pull and the synced store in `src/tutorialProgress.ts`, and the wiring in `src/main.tsx`.
- `test/tutorial-progress-sync.test.ts` covers the pull, the upload, the order, the timeout, and the failures.

### U4 - Browser test (e2e, REQ-001 AC-3)

- `tutorial.spec.ts` reaches the history step, then opens a second context and finds the history step.

### U5 - Living docs

- The three component manifests and docs, `docs/decisions-index.md`, `docs/architecture-overview.md`, and `README.md`.
- `product.yml` moves to 0.23.0 in P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/migrations/005_tutorial_progress.sql`, `src/sync-server/src/tutorialProgress.ts`, `src/sync-server/test/tutorial-progress-store.test.ts`, `src/sync-server/test/storage.test.ts`, `src/sync-server/test/pg.ts` | 1 | U2 reads the store | port:5432 |
| U2 | U1 | `src/sync-server/src/canvasApi.ts`, `src/sync-server/src/index.ts`, `src/sync-server/docs/openapi.yaml`, `src/sync-server/test/tutorial-progress-api.test.ts`, `docs/agent-api.md` | 2 | Needs the U1 store | none |
| U3 | U2 | `src/canvas-web/src/tutorialProgressApi.ts`, `src/canvas-web/src/tutorialProgress.ts`, `src/canvas-web/src/main.tsx`, `src/canvas-web/test/tutorial-progress-sync.test.ts` | 3 | Calls the U2 routes | none |
| U4 | U3 | `src/e2e/tests/tutorial.spec.ts` | 4 | none | port:1234, port:5173, port:8080 |
| U5 | U3 | `README.md`, `docs/decisions-index.md`, `docs/architecture-overview.md`, `src/sync-server/component.yml`, `src/sync-server/docs/data-contract.md`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/data-contract.md`, `src/canvas-web/docs/test-coverage.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md` (living docs unit) | 4 | none | none |

- `docs/agent-api.md` moves to U2, since the U2 route test reads it.
- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The server record wins at page start. See A-001 in the risk register.
