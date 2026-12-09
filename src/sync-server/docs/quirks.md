---
title: "Quirks: Sync Server"
summary: "Unusual behaviour in the sync server and the reasons for it."
status: "active"
version: "0.1.0"
---
# Quirks - Sync Server

**Component:** sync-server

## Quirks

| ID | Quirk | Reason | Where |
|----|-------|--------|-------|
| Q-1 | `onRequest` answers `/health` itself, then throws `null` | Hocuspocus skips its default HTTP response when the hook rejects with a falsy value | `src/index.ts`, `onRequest` |
| Q-2 | `onConnect` throws `{ reason: "invalid-canvas-id" }`, an object with no `message` | Hocuspocus denies the document without a console stack trace | `src/index.ts`, `onConnect` |
| Q-3 | The server sets `stopOnSignals: false` | `src/main.ts` owns `SIGINT` and `SIGTERM`, so it can log a failed stop and pick the exit code | `src/index.ts`, `src/main.ts` |

## Effect on change

- A Hocuspocus upgrade can change Q-1 or Q-2. Run the integration suite after any upgrade.
- Code that embeds `createSyncServer` must stop the server itself.
