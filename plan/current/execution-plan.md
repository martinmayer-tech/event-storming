# Execution Plan - Persistence and JSON exchange

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000004-persistence-export
**Version:** 0.4.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-postgres-storage.md](requirements/req-001-postgres-storage.md) | Canvases survive a server restart through PostgreSQL storage |
| [req-002-canvas-kept-when-empty.md](requirements/req-002-canvas-kept-when-empty.md) | A canvas keeps its stickies after the last client leaves |
| [req-003-json-export.md](requirements/req-003-json-export.md) | A canvas downloads as a versioned JSON file |
| [req-004-json-import.md](requirements/req-004-json-import.md) | A JSON file merges into a canvas after full validation |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Stickies kept across a graceful restart | 0 lost of 2,000 | Integration test on one database |
| NFR-002 | Performance | Delay from a change to its store | 2 s or less | Integration test with a timed read |
| NFR-003 | Security | Import checks every field before any write | 5 MB and 10,000 stickies at most | Unit tests on each rule |
| NFR-004 | Security | No connection string or sticky text in logs | 0 occurrences | Unit test on the log lines |
| NFR-005 | Performance | Sync latency gate | 110% of the baseline or less | Performance gate in CI |

## API Summary

Not applicable. This row adds no HTTP endpoint (ADR-0012). The Yjs protocol stays unchanged.

## Data Model Summary

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| `canvas_documents` | sync-server | `canvas_id` (primary key), `state`, `updated_at` | One row per canvas |
| `schema_migrations` | sync-server | `version` (primary key), `applied_at` | One row per applied migration file |
| Canvas file | board-model | `format`, `version`, `canvasId`, `exportedAt`, `stickies` | Holds the stickies of one canvas |

## Component Interactions

```mermaid
flowchart LR
    W[canvas-web] -->|Hocuspocus WebSocket| S[sync-server]
    S -->|SQL through pg| P[(PostgreSQL)]
    W -->|exportCanvas, parseCanvasJson, importCanvas| B[board-model]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change: `createSyncServer` gains an optional `databaseUrl` | `src/sync-server/test/sync-server.test.ts`, `src/e2e/perf/seed.test.ts`, `src/e2e/perf/syncLatency.test.ts` call it without a database and keep working | U2 |
| Public interface change: `main.ts` exits without `DATABASE_URL` | `src/e2e/playwright.config.ts`, `src/e2e/perf/ci.config.ts`, `src/e2e/perf/gpu.config.ts` start the server and need `SYNC_STORAGE=memory` | U4 |
| Schema change: new tables `canvas_documents` and `schema_migrations` | none found | U2 |
| Output change: new buttons and status in the canvas page | `src/canvas-web/test/canvas-page.test.tsx` queries buttons by name. The new names do not clash. | U3 |
| Workflow job edit: the test job and the Docker Compose job in `ci.yml` | none found | U4 |
| New test file: `src/board-model/test/canvas-json.test.ts` | Picked up by the board-model Vitest include `test/**/*.test.ts` | U1 |
| New test file: `src/sync-server/test/storage.test.ts` | Picked up by `src/sync-server/vitest.config.ts` | U2 |
| New test file: `src/canvas-web/test/canvas-json-controls.test.tsx` | Picked up by the canvas-web Vitest config | U3 |
| New test file: `src/e2e/tests/json-exchange.spec.ts` | Picked up by `src/e2e/playwright.config.ts` test dir | U5 |

## Branch-point reads

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/index.ts` | 6e68cdc | U1 |
| `src/board-model/src/canvasJson.ts` | new | U1 |
| `src/sync-server/src/index.ts` | 88ba374 | U2 |
| `src/sync-server/src/main.ts` | 88ba374 | U2 |
| `src/sync-server/src/storage.ts` | new | U2 |
| `src/sync-server/migrations/001_canvas_documents.sql` | new | U2 |
| `src/sync-server/package.json` | 88ba374 | U2 |
| `pnpm-lock.yaml` | b6d89ce | U2 |
| `src/sync-server/Dockerfile` | 88ba374 | U4 |
| `src/canvas-web/src/CanvasPage.tsx` | b6d89ce | U3 |
| `src/canvas-web/src/CanvasJsonControls.tsx` | new | U3 |
| `src/canvas-web/src/styles.css` | b6d89ce | U3 |
| `docker-compose.yml` | 88ba374 | U4 |
| `.github/workflows/ci.yml` | b6d89ce | U4 |
| `src/e2e/playwright.config.ts` | 88ba374 | U4 |
| `src/e2e/perf/ci.config.ts` | b6d89ce | U4 |
| `src/e2e/perf/gpu.config.ts` | b6d89ce | U4 |
| `src/e2e/tests/json-exchange.spec.ts` | new | U5 |
| `README.md` | b6d89ce | U6 |
| `src/sync-server/component.yml` | 6e68cdc | U6 |
| `src/board-model/component.yml` | 6e68cdc | U6 |
| `src/canvas-web/component.yml` | b6d89ce | U6 |

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/canvasJson.ts`, `src/board-model/src/index.ts`, `src/board-model/test/canvas-json.test.ts` | 1 | none | none |
| U2 | none | `src/sync-server/src/*`, `src/sync-server/migrations/*`, `src/sync-server/test/storage.test.ts`, `src/sync-server/test/pg.ts`, `src/sync-server/package.json`, `pnpm-lock.yaml` | 1 | none | pnpm-lock.yaml, port:5432 test database |
| U3 | U1 | `src/canvas-web/src/CanvasJsonControls.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/test/canvas-json-controls.test.tsx` | 2 | none | none |
| U4 | U2 | `docker-compose.yml`, `src/sync-server/Dockerfile`, `.github/workflows/ci.yml`, `src/e2e/playwright.config.ts`, `src/e2e/perf/ci.config.ts`, `src/e2e/perf/gpu.config.ts` | 2 | none | none |
| U5 | U3, U4 | `src/e2e/tests/json-exchange.spec.ts` | 3 | none | port:1234, port:5173 |
| U6 | U1, U2, U3, U4 | `src/*/component.yml`, `src/*/docs/*`, `docs/about.md`, `docs/architecture-overview.md`, `README.md` (living docs unit) | 3 | none | none |

## Assumptions

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | The full Yjs state for 2,000 stickies stays under 1 MB | Stores slow down and need an update log |
| A-002 | The `postgres:16` CI service starts within the job's health check window | The test job fails before tests run |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |
