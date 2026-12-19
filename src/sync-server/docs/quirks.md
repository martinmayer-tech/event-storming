---
title: "Quirks: Sync Server"
summary: "Unusual behaviour in the sync server and the reasons for it."
status: "active"
version: "0.7.0"
---
# Quirks - Sync Server

**Component:** sync-server

## Quirks

| ID | Quirk | Reason | Where |
|----|-------|--------|-------|
| Q-1 | `onRequest` answers `/health` itself, then throws `null` | Hocuspocus skips its default HTTP response when the hook rejects with a falsy value | `src/index.ts`, `onRequest` |
| Q-2 | `onConnect` and `onAuthenticate` throw objects with a `reason` and no `message`, such as `{ reason: "forbidden" }` | Hocuspocus denies the document without a console stack trace, and the provider receives the reason | `src/index.ts`, `onConnect`, `onAuthenticate` |
| Q-3 | The server sets `stopOnSignals: false` | `src/main.ts` owns `SIGINT` and `SIGTERM`, so it can log a failed stop and pick the exit code | `src/index.ts`, `src/main.ts` |
| Q-4 | Storage errors log the error `code` and never the message | The message can hold the connection string | `src/storage.ts`, `src/main.ts` |
| Q-5 | The database tests skip without `TEST_DATABASE_URL`, and throw when the `CI` variable exists | A local run needs no database, and CI cannot skip the tests by mistake | `test/pg.ts` |
| Q-6 | `stop()` closes the connection pool after `server.destroy()` | `destroy()` stores every loaded canvas, so the pool must stay open until it ends | `src/index.ts` |
| Q-7 | Token expiry and `closeConnections` close the whole WebSocket with code 4401, not only the document | The provider ignores a close of one document alone. A socket close makes it reconnect with a fresh token. Other canvases on that socket reconnect too and pass the checks again. | `src/index.ts`, `closeTracked` |
| Q-8 | A viewer's connection reports the scope `readonly`. An owner or an editor gets `read-write`. | Hocuspocus sends the scope from `connectionConfig.readOnly`. `canvas-web` reads it to hide the edit controls. | `src/index.ts`, `onAuthenticate` |
| Q-9 | A known API path called with the wrong method answers 404 `not-found`, not 405 | The router matches method and path together, and any miss answers 404 | `src/api.ts`, `matchRoute` |
| Q-10 | `Member.email` can hold null | The server stores only a verified email. A token with no verified email leaves the column empty. | `src/access.ts`, `verifiedEmail` |
| Q-11 | An API call reads membership with `listAccess` and never with `resolveRole` | An API call must never claim a canvas or accept an invite. Only a WebSocket connection does. | `src/api.ts`, `callerRole` |
| Q-12 | The test files run one at a time (`fileParallelism: false`) | Several files reset the one shared test database | `vitest.config.ts` |
| Q-13 | The verifier refuses a token at or past its `exp` with `invalid-token` at once. The 30 s clock tolerance applies to `nbf` and `iat` only. | With tolerance on `exp`, a recently expired token opened a connection, and the expiry timer closed it at once with `token-expired`. The provider reconnected with the same token in a loop (ADR-0016). | `src/auth.ts`, `createTokenVerifier` |
| Q-14 | The verifier takes an injectable `now` clock | Tests check the `exp` boundary to the millisecond | `src/auth.ts`, `TokenVerifierOptions.now` |
| Q-15 | The server sends each awareness update back to its sender too | Hocuspocus broadcasts awareness to every connection on the document. `canvas-web` relies on the echo: its 4 s heartbeat keeps an idle link under its 10 s dead-link timeout (ADR-0016). | `@hocuspocus/server`, `canvas-web/test/sync-link.test.ts` |
| Q-16 | Each shadow document and each REST replica calls `getMap("stickies")` before it applies any update | A root that first appears through `applyUpdate` gets a generic type, and a later `getMap` on it fails (spike quirk Q1) | `src/updateCheck.ts`, `Shadow.rebuild`, `src/canvasApi.ts`, `write` |
| Q-17 | `beforeSync` throws the object `{ reason: "invalid-update" }`, never `null` or a string | A hook that throws `null` or a string leaves the connection stuck (spike quirk Q2) | `src/updateCheck.ts`, `beforeSync` |
| Q-18 | A refused client sees close code 1000 with the reason `invalid-update` | The provider rewrites a document close code to 1000. Only the reason string reaches the client (spike quirk Q3). | `@hocuspocus/provider`, `canvas-web/src/session.ts` |
| Q-19 | Every refused update writes a Hocuspocus `console.error`, even with `quiet: true` | Hocuspocus logs each hook refusal itself. The server adds one `update-refused` line (spike quirk Q4). | `@hocuspocus/server` |
| Q-20 | The check refuses a sticky that a client writes one field per transaction | The first update holds an empty map, which breaks the rules. `addSticky` writes the whole map in one transaction (spike quirk Q5). | `board-model`, `docs/agent-api.md` |
| Q-21 | Each REST call logs a `disconnected` event with `socketId: "server"` | Each route opens and closes a Hocuspocus direct connection, and `onDisconnect` runs for it | `src/canvasApi.ts`, `src/index.ts`, `onDisconnect` |
| Q-22 | Retired. With `SYNC_STORAGE=memory`, a canvas now survives its unload. | A memory document store keeps each canvas state until a restart (ADR-0103). | `src/storage.ts`, `createMemoryDocumentStore` |
| Q-23 | `onUpgrade` throws `null` after `ws` takes the event stream socket | Hocuspocus skips its own upgrade when the hook rejects with a falsy value, as for `onRequest` (Q-1) | `src/index.ts`, `onUpgrade`, `src/events.ts` |
| Q-24 | The agent token, sticky, export, import, and event stream routes answer a malformed id with 400 `invalid-body`. The sharing routes keep `invalid-canvas-id`. | The OpenAPI file names `invalid-body` for the routes of ADR-0019 and ADR-0021. The sharing routes keep their codes for existing clients. | `src/api.ts`, `src/canvasApi.ts`, `src/events.ts` |
| Q-25 | An agent token gets 403 `not-member` on the sharing routes, and `human-only` on the token routes | An agent subject holds no member row. Agents never manage sharing (ADR-0019). | `src/api.ts` |
| Q-26 | The event stream answers a JSON `{"type":"ping"}` with `{"type":"pong"}`. `ws` answers protocol ping frames itself. | The stream skips parsing a message over 256 bytes, and ignores every other message | `src/events.ts` |
| Q-27 | Right after a trim, a full canvas holds 9,901 history entries, not 10,000 | The Postgres store trims on every 100th insert and keeps 9,901, so the table never passes 10,000 between trims (ADR-0028) | `src/history.ts`, `createPostgresHistoryStore` |
| Q-28 | The insert counter that times the trim lives in memory, so each start trims on the first insert per canvas | A restart loses the counter. Trimming at once keeps the 10,000 bound. Two processes on one canvas can each add 99 rows before a trim. | `src/history.ts`, `createPostgresHistoryStore` |
| Q-29 | The awareness hook drops a bad update in silence and never throws | A hook that throws closes the connection, and a harmless client with extra fields would reconnect in a loop (ADR-0150) | `src/awarenessFilter.ts` |

## Effect on change

- A Hocuspocus upgrade can change Q-1, Q-2, Q-7, Q-8, Q-15, Q-16 to Q-23, and Q-29. Run the integration suite after any upgrade.
- A route added to `src/canvasApi.ts` needs an entry in `CANVAS_API_ROUTES`, the OpenAPI file, and `docs/agent-api.md`. The AC-3 test checks all three.
- Code that embeds `createSyncServer` must stop the server itself.
- A new migration file needs the next `NNN_` number. The runner sorts file names and applies each one once.
- A route added to `src/api.ts` needs a no-token test, since `matchRoute` decides which paths reach the token check.
