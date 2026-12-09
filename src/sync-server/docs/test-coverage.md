---
title: "Test Coverage: Sync Server"
summary: "The tests that cover the sync server."
status: "active"
version: "0.4.0"
---
# Test Coverage - Sync Server

**Component:** sync-server
**Suites:** Vitest, with a real server on a free port

- `src/sync-server/test/sync-server.test.ts` runs without a database.
- `src/sync-server/test/storage.test.ts` needs PostgreSQL.
- `src/sync-server/test/main.test.ts` starts `src/main.ts` as a process.
- `src/sync-server/test/import-sync.test.ts` imports 10,000 stickies on one client and checks that a second client receives them all.

`test/pg.ts` reads `TEST_DATABASE_URL`. Without it, the storage suite skips and logs a warning. When the `CI` variable exists and `TEST_DATABASE_URL` is missing, the suite throws, so CI cannot skip it. `resetDatabase` drops both tables, so point the variable at a throwaway database.

## Counts

| Kind | Cases |
|------|-------|
| Unit | 1 |
| Integration | 15 |
| End-to-end | 1, shared with `canvas-web` |

## Cases

| Case | Kind | Covers |
|------|------|--------|
| Port and URL | integration | The server listens on a free port and reports its `ws` URL |
| AC-1 | integration | Provider B on canvas "demo" lists the sticky that provider A adds |
| AC-2 | integration | The server refuses canvas "Bad Id!", logs `rejected`, and the provider never syncs |
| AC-2 | unit | `isValidCanvasId` accepts ids that match `^[a-z0-9-]{1,64}$` only |
| AC-3 | integration | `GET /health` answers 200 with `{"status":"ok"}` |
| E2E AC-1 and AC-2 | end-to-end | `src/e2e/tests/two-clients.spec.ts` syncs stickies between two browsers |
| REQ-001 migrations | integration | The first start applies the migration. A second start applies none. |
| REQ-001 concurrent start | integration | Two concurrent starts both succeed |
| REQ-001 AC-1 | integration | 2,000 stickies survive a graceful stop and a new server |
| REQ-001 last change | integration | A change made just before stop survives |
| REQ-001 AC-2 | integration | A change reaches PostgreSQL within 2 s and logs one `canvas-stored` event |
| REQ-001 AC-3 | integration | An unreachable database rejects start-up, and the error never holds the URL |
| REQ-002 AC-1 | integration | A new client sees every sticky after the last client leaves |
| REQ-002 AC-2 | integration | Two canvases stay separate |
| REQ-001 logging | integration | Log lines never hold the database URL or sticky text |
| REQ-001 `main.ts` unset | integration | `main.ts` exits 1 with `storage-unavailable` when `DATABASE_URL` is unset. This case needs no database. |
| REQ-001 `main.ts` memory | integration | `main.ts` listens with memory storage when `SYNC_STORAGE` is `memory`, and exits 0 on `SIGTERM`. This case needs no database. |

## Gaps

- No test sends a message over the 1 MiB cap.
- No test checks the `connected` and `disconnected` log lines.
- No test covers a failed stop in `src/main.ts`.
- No test covers a crash, so the loss of up to 2 s of edits stays unmeasured.
