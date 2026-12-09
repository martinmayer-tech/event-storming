---
title: "Quirks: Sync Server"
summary: "Unusual behaviour in the sync server and the reasons for it."
status: "active"
version: "0.4.0"
---
# Quirks - Sync Server

**Component:** sync-server

## Quirks

| ID | Quirk | Reason | Where |
|----|-------|--------|-------|
| Q-1 | `onRequest` answers `/health` itself, then throws `null` | Hocuspocus skips its default HTTP response when the hook rejects with a falsy value | `src/index.ts`, `onRequest` |
| Q-2 | `onConnect` throws `{ reason: "invalid-canvas-id" }`, an object with no `message` | Hocuspocus denies the document without a console stack trace | `src/index.ts`, `onConnect` |
| Q-3 | The server sets `stopOnSignals: false` | `src/main.ts` owns `SIGINT` and `SIGTERM`, so it can log a failed stop and pick the exit code | `src/index.ts`, `src/main.ts` |
| Q-4 | Storage errors log the error `code` and never the message | The message can hold the connection string | `src/storage.ts`, `src/main.ts` |
| Q-5 | The database tests skip without `TEST_DATABASE_URL`, and throw when the `CI` variable exists | A local run needs no database, and CI cannot skip the tests by mistake | `test/pg.ts` |
| Q-6 | `stop()` closes the connection pool after `server.destroy()` | `destroy()` stores every loaded canvas, so the pool must stay open until it ends | `src/index.ts` |

## Effect on change

- A Hocuspocus upgrade can change Q-1 or Q-2. Run the integration suite after any upgrade.
- Code that embeds `createSyncServer` must stop the server itself.
- A new migration file needs the next `NNN_` number. The runner sorts file names and applies each one once.
