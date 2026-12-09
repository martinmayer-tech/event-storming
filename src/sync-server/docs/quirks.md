---
title: "Quirks: Sync Server"
summary: "Unusual behaviour in the sync server and the reasons for it."
status: "active"
version: "0.6.0"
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

## Effect on change

- A Hocuspocus upgrade can change Q-1, Q-2, Q-7, Q-8, or Q-15. Run the integration suite after any upgrade.
- Code that embeds `createSyncServer` must stop the server itself.
- A new migration file needs the next `NNN_` number. The runner sorts file names and applies each one once.
- A route added to `src/api.ts` needs a no-token test, since `matchRoute` decides which paths reach the token check.
