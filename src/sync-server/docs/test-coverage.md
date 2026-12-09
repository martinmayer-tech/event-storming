---
title: "Test Coverage: Sync Server"
summary: "The tests that cover the sync server."
status: "active"
version: "0.6.0"
---
# Test Coverage - Sync Server

**Component:** sync-server
**Suites:** Vitest, with a real server on a free port and locally signed tokens

| File | Tests | Needs |
|------|-------|-------|
| `src/sync-server/test/auth.test.ts` | 13 | Nothing |
| `src/sync-server/test/access.test.ts` | 30 | 14 run on the memory store. 16 run on PostgreSQL. |
| `src/sync-server/test/sync-server.test.ts` | 21 | Nothing |
| `src/sync-server/test/main.test.ts` | 6 | Nothing. It starts `src/main.ts` as a process. |
| `src/sync-server/test/storage.test.ts` | 9 | PostgreSQL |
| `src/sync-server/test/import-sync.test.ts` | 1 | Nothing. It imports 10,000 stickies on one client and checks that a second client receives them all. |
| `src/sync-server/test/api.test.ts` | 17 | 16 run on the memory store. 1 runs on PostgreSQL. |
| `src/sync-server/test/access-race.test.ts` | 1 | Nothing. It delays the role lookup and removes the member during it. |
| `src/sync-server/test/offline.test.ts` | 3 | Nothing. A TCP relay in the test cuts and restores the link between providers and the server. |
| Total | 101 | 26 need PostgreSQL |

`test/tokens.ts` makes a local RS256 key pair through `createTestKeys()`. Every test signs its tokens with it, and the server trusts only that key. No test calls Keycloak. The package exports the helper as `@event-storming/sync-server/testing`.

`test/pg.ts` reads `TEST_DATABASE_URL`. Without it, the database suites skip and log a warning. When the `CI` variable exists and `TEST_DATABASE_URL` is missing, the suite throws, so CI cannot skip it. `resetDatabase` drops all five tables, so point the variable at a throwaway database.

`vitest.config.ts` sets `fileParallelism: false`. Several files reset the one test database, so the files run one at a time.

## Counts

| Kind | Cases |
|------|-------|
| Unit | 29 |
| Integration | 72 |
| End-to-end | 22 in `src/e2e`, shared with `canvas-web` |

The unit cases are the 13 token verifier cases, the 14 memory store cases, `isValidCanvasId`, and `isAllowedOrigin`.

## Cases

| Case | Kind | Covers |
|------|------|--------|
| Port and URL | integration | The server listens on a free port and reports its `ws` URL |
| AC-1 (0000001) | integration | Provider B on canvas "demo" lists the sticky that provider A adds |
| AC-2 (0000001) | integration | The server refuses canvas "Bad Id!", logs `rejected`, and the provider never syncs |
| AC-2 (0000001) | unit | `isValidCanvasId` accepts ids that match `^[a-z0-9-]{1,64}$` only |
| AC-3 (0000001) | integration | `GET /health` answers 200 with `{"status":"ok"}` |
| REQ-001 (0000004) | integration | The nine storage cases: migrations, a concurrent start, 2,000 stickies across a restart, the last change, the 2 s store, fail fast, an empty canvas, two canvases, and the logging policy |
| REQ-001 (0000004) `main.ts` | integration | `main.ts` exits 1 with `storage-unavailable` without `DATABASE_URL`, and listens with `SYNC_STORAGE=memory` |
| REQ-002 AC-1 | unit | The verifier accepts a token from the trusted key with the right issuer and audience |
| REQ-002 AC-1 | unit | `emailVerified` reads false unless the claim is exactly `true` |
| REQ-002 AC-2 | unit | The verifier refuses a missing, malformed, forged, wrong-audience, wrong-issuer, expired, or subject-less token |
| REQ-001 AC-2 (0000006) | unit | The verifier refuses a token that expired 1 s ago with `invalid-token`. At its `exp` it refuses, and 1 ms before it accepts. The 30 s tolerance stays for `nbf`. |
| REQ-002 length | unit | The verifier refuses a token over 8,192 characters before any parse |
| REQ-002 logging | unit | The error message never holds the token |
| REQ-002 AC-1 | integration | A valid token opens the canvas |
| REQ-002 AC-2 | integration | The server refuses five bad tokens and logs one `invalid-token` line for each |
| REQ-002 AC-3 | integration | The server closes the connection at token expiry, and the provider reconnects with a fresh token |
| REQ-001 AC-2 (0000006) refusal | integration | A token that expired 10 s ago gets `invalid-token` at once. The log holds a `rejected` line, and no `connected` or `token-expired` line. |
| REQ-001 AC-1 (0000006) | integration | One provider edits behind a cut link while two others edit online. Adds, edits, moves, and deletes on both sides converge within 10 s of the link returning, and a fresh client loads the same state. A delete wins over a concurrent move or edit. Different fields of one sticky merge. |
| REQ-001 AC-2 (0000006) offline | integration | A token that expires during the cut renews on reconnect, and the offline edits sync. A stale expired token gets `invalid-token` with no `token-expired` loop. |
| REQ-002 `main.ts` | integration | `main.ts` exits 1 with `auth-config-missing` without `OIDC_ISSUER` |
| REQ-003 AC-1 | integration | Of two first openers, exactly one owns the canvas and the other gets `forbidden`. Both stores cover the claim race. |
| REQ-003 AC-2 | integration | The server refuses a signed-in non-member with `forbidden`. The owner row stores only a verified email, in lower case. |
| REQ-003 AC-3 | integration | The owner and an editor survive a restart on PostgreSQL, and a non-member stays refused |
| REQ-004 store | unit and integration | An invite turns into membership for a verified matching email only, once per user. A repeat invite updates the role. An invite for a member changes the role. The owner stays untouched. |
| REQ-004 AC-1 | integration | Through the API, an invite turns into membership when the invitee opens the canvas, on both stores |
| REQ-004 AC-2 | integration | A removal closes the editor's connection within 1 s, and the reconnect gets `forbidden` |
| REQ-004 role change | integration | A role change closes the member's connection, which reconnects read-only |
| REQ-004 AC-3 | integration | The API answers 403 to an editor's `PUT`, 401 without a token, 400 for role `admin`, and 404 for an unknown canvas |
| REQ-004 refusals | integration | 401 on every route without a token and for forged or expired tokens. 403 to a non-member and to an editor's `DELETE`. 409 for the owner. 404 for a withdrawn invite or an unknown member. |
| REQ-004 input | integration | 400 for bad path parameters, bad bodies, and a body over 4,096 bytes, with no change stored |
| REQ-004 routing | integration | Unknown `/api` paths answer 404 JSON, and `/health` still answers |
| REQ-004 logging | integration | No API log line holds a token or an email address |
| REQ-004 `closeConnections` | integration | It closes a removed member within 1 s and leaves other members and other canvases open |
| REQ-005 AC-1 | integration | The server drops a viewer's update, and the owner never receives it |
| REQ-005 AC-3 | integration | A viewer still follows the owner's changes live |
| REQ-006 AC-1 | integration | A listed origin with a valid token connects. The API answer carries `Access-Control-Allow-Origin` and `Vary: Origin`, and a preflight gets 204. |
| REQ-006 AC-2 | integration | A foreign origin gets `origin` before the token check. The API answers 403 with no CORS headers. |
| REQ-006 exact match | integration | An origin that matches only as a pattern or a prefix, or one over 2,048 characters, gets refused |
| REQ-006 AC-3 | integration | A client with no `Origin` header and no token gets `invalid-token` |
| REQ-006 helper | unit | `isAllowedOrigin` passes a missing header and compares exact strings only |
| REQ-006 `main.ts` | integration | `main.ts` exits 1 with `origin-config-missing` when `ALLOWED_ORIGINS` is unset, empty, or holds only commas and spaces |
| Large import | integration | 10,000 imported stickies reach a second client |
| E2E | end-to-end | `src/e2e/tests/*.spec.ts` sign in through Keycloak and drive the server through `canvas-web` |

## Gaps

- No test sends a message over the 1 MiB cap.
- No test checks the `connected` and `disconnected` log lines.
- No test covers a failed stop in `src/main.ts`.
- No test covers a crash, so the loss of up to 2 s of edits stays unmeasured.
- No test covers a key set that stays out of reach. The unit tests use a local key set only.
- No test covers `api-error` or `auth-error`.
