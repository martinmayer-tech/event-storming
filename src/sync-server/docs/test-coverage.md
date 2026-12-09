---
title: "Test Coverage: Sync Server"
summary: "The tests that cover the sync server."
status: "active"
version: "0.1.0"
---
# Test Coverage - Sync Server

**Component:** sync-server
**Suite:** `src/sync-server/test/sync-server.test.ts` (Vitest, real server on a free port)

## Counts

| Kind | Cases |
|------|-------|
| Unit | 1 |
| Integration | 4 |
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

## Gaps

- No test sends a message over the 1 MiB cap.
- No test checks the `connected` and `disconnected` log lines.
- No test covers the signal handling in `src/main.ts`.
