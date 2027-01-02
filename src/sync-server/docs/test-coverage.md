---
title: "Test Coverage: Sync Server"
summary: "The tests that cover the sync server."
status: "active"
version: "0.24.0"
---
# Test Coverage - Sync Server

**Component:** sync-server
**Suites:** Vitest, with a real server on a free port and locally signed tokens

| File | Tests | Needs |
|------|-------|-------|
| `src/sync-server/test/auth.test.ts` | 15 | Nothing |
| `src/sync-server/test/access.test.ts` | 52 | 25 run on the memory store. 27 run on PostgreSQL. |
| `src/sync-server/test/sync-server.test.ts` | 24 | Nothing |
| `src/sync-server/test/main.test.ts` | 12 | Nothing. It starts `src/main.ts` as a process. |
| `src/sync-server/test/storage.test.ts` | 10 | PostgreSQL |
| `src/sync-server/test/import-sync.test.ts` | 3 | Nothing. It imports 10,000 stickies on one client and checks that a second client receives them all. It syncs an offline import and checks the 16 MiB cap. |
| `src/sync-server/test/api.test.ts` | 24 | 23 run on the memory store. 1 runs on PostgreSQL. |
| `src/sync-server/test/access-recheck.test.ts` | 5 | Nothing. It holds each body open while access changes. |
| `src/sync-server/test/oversized-body.test.ts` | 6 | Nothing. It uploads whole bodies over their cap to a real server. |
| `src/sync-server/test/user-limits.test.ts` | 9 | PostgreSQL for 2 cases |
| `src/sync-server/test/awareness-limits.test.ts` | 8 | Nothing. It sends forged awareness updates to a real server. |
| `src/sync-server/test/message-pace.test.ts` | 8 | Nothing. 4 use a fake clock, and 4 flood a real server. |
| `src/sync-server/test/access-race.test.ts` | 1 | Nothing. It delays the role lookup and removes the member during it. |
| `src/sync-server/test/offline.test.ts` | 3 | Nothing. A TCP relay in the test cuts and restores the link between providers and the server. |
| `src/sync-server/test/agent-tokens.test.ts` | 53 | 25 run on the memory store or need nothing. 28 run on PostgreSQL, and 1 of them skips by design. |
| `src/sync-server/test/agent-api.test.ts` | 26 | 24 run on the memory store. 2 run on PostgreSQL. |
| `src/sync-server/test/update-check.test.ts` | 35 | 24 need nothing. 11 run on PostgreSQL. |
| `src/sync-server/test/canvas-api.test.ts` | 23 | 22 run on the memory store. 1 runs on PostgreSQL. |
| `src/sync-server/test/events.test.ts` | 23 | Nothing. Each test opens streams with `ws`. |
| `src/sync-server/test/events-stop.test.ts` | 1 | Nothing. It holds one admission until `stop()` starts. |
| `src/sync-server/test/presence.test.ts` | 17 | Nothing. 10 test the registry and the names with fake timers. 7 start a server. |
| `src/sync-server/test/history.test.ts` | 19 | Nothing. The recorder runs on Yjs documents and the memory store. |
| `src/sync-server/test/history-store.test.ts` | 5 | PostgreSQL |
| `src/sync-server/test/history-wiring.test.ts` | 4 | 3 run on the memory store. 1 runs on PostgreSQL. |
| `src/sync-server/test/presence-history-api.test.ts` | 4 | Nothing |
| `src/sync-server/test/phase-notes-api.test.ts` | 7 | Nothing. Each test runs on the memory store. |
| `src/sync-server/test/proximity-chat.test.ts` | 10 | Nothing. A fake `call` stands in for the proximity service (ADR-0213). |
| `src/sync-server/test/chat-api.test.ts` | 9 | Nothing. A fake proximity service runs on a local port, and each server runs on the memory store (ADR-0213). |
| `src/sync-server/test/history-bounded.test.ts` | 5 | Nothing. A gated memory store holds each write. |
| `src/sync-server/test/proximity.test.ts` | 7 | Nothing. A fake proximity service and token endpoint run on a local port, and each server runs on the memory store (ADR-0213). |
| `src/sync-server/test/conversation-store.test.ts` | 12 | 6 need nothing. 6 need PostgreSQL, and run one contract on the PostgreSQL store with migration 013 (ADR-0216). |
| `src/sync-server/test/conversations-api.test.ts` | 9 | Nothing. A recording proximity client stands in for the service, and each server runs on the memory store (ADR-0216). |
| `src/sync-server/test/tutorial-progress-store.test.ts` | 17 | PostgreSQL for the 1 table case. The rest need nothing. |
| `src/sync-server/test/tutorial-progress-api.test.ts` | 9 | Nothing. Each test runs on the memory store. |
| `src/sync-server/test/rate-limit.test.ts` | 5 | Nothing. A fake clock drives the window. |
| `src/sync-server/test/storage-error.test.ts` | 4 | Nothing. A fake pool rejects each query. |
| `src/sync-server/test/config-manifest.test.ts` | 3 | Nothing. It reads the source, the manifest, and the interface contract. |
| `src/sync-server/test/team.test.ts` | 25 | Nothing. It runs the team API on a memory directory (ADR-0169, ADR-0174). |
| `src/sync-server/test/team-handover.test.ts` | 8 | 4 run on the memory stores. 4 run on PostgreSQL. |
| `src/sync-server/test/team-keycloak.test.ts` | 10 | A Keycloak with the test realm at `TEST_KEYCLOAK_URL`. It skips without one. The mail case also needs Mailpit at `TEST_MAILPIT_URL` (ADR-0172). One case changes a new person's own email through the confirm link (ADR-0182). One case gives and takes the set-up role, saves a chosen username, meets a clash, and turns a changed address unverified (ADR-0233). |
| `src/sync-server/test/team-config.test.ts` | 3 | Nothing |
| `src/sync-server/test/mailer.test.ts` | 5 | Nothing. A fake SMTP server on a local port takes the mail (ADR-0175). |
| `src/sync-server/test/support-requests.test.ts` | 9 | 4 run on the memory store. 5 run on PostgreSQL. |
| `src/sync-server/test/team-support.test.ts` | 16 | Nothing. 10 run the support routes and 6 run the approve and decline script, all on a memory directory and a fake mailer. |
| `src/sync-server/test/team-email-change.test.ts` | 23 | 18 run on memory stores with a fake clock and a fake mailer. 5 run on PostgreSQL (ADR-0176). 4 check the confirm token of ADR-0182. |
| `src/sync-server/test/canvas-home.test.ts` | 9 | Nothing. The name and list routes run on the memory store, and 1 case checks the card preview. |
| `src/sync-server/test/canvas-summaries.test.ts` | 2 | PostgreSQL. It checks the summary columns and a row stored before them (ADR-0181). |
| `src/sync-server/test/account.test.ts` | 15 | Nothing. `GET` and `PATCH /api/v1/team/me` and the confirm route run on a memory directory, a fake clock, and a fake mailer (ADR-0182). |
| `src/sync-server/test/board-objects-api.test.ts` | 6 | Nothing. The lane, frame, and connector routes run on the memory store (ADR-0190). |
| `src/sync-server/test/workshop-api.test.ts` | 8 | Nothing. The writer rules, the self message, the follow relay, and the workshop route run on the memory store (ADR-0191). The sticky routes take the `glossary` kind and the `rephrase` flag and refuse a bad flag (ADR-0193). |
| `src/sync-server/test/team-agent-tokens-store.test.ts` | 23 | 11 run on the memory store. 12 run on PostgreSQL (ADR-0194, ADR-0211). |
| `src/sync-server/test/team-agent-tokens-api.test.ts` | 31 | 29 run on the memory store. 2 run on PostgreSQL (ADR-0194, ADR-0195, ADR-0211). |
| `src/sync-server/test/sticky-batches-api.test.ts` | 10 | Nothing. The batch route runs on the memory store (ADR-0194). |
| `src/sync-server/test/sticky-batches-v2-api.test.ts` | 4 | Nothing. The batch route runs on the memory store (ADR-0197). |
| `src/sync-server/test/agent-names.test.ts` | 4 | Nothing. Agent REST writes run on the memory store (ADR-0197). |
| `src/sync-server/test/arrange-api.test.ts` | 4 | Nothing. The arrange route runs on the memory store (ADR-0197). |
| `src/sync-server/test/team-token-required.test.ts` | 5 | Nothing. 4 call the routes on the memory store, and 1 reads `openapi.yaml` (ADR-0197). |
| `src/sync-server/test/token-expiry.test.ts` | 31 | Nothing. 29 check the choices and the memory token store, and 2 call the token routes (ADR-0197). |
| `src/sync-server/test/format-api.test.ts` | 5 | Nothing. The format routes, the deprecated phase routes, and the canvas list run on the memory store (ADR-0198). |
| `src/sync-server/test/batch-moves.test.ts` | 4 | Nothing. 2 run the update check alone, and 2 call the routes on the memory store (ADR-0202). |
| `src/sync-server/test/board-image-api.test.ts` | 9 | Nothing. 5 parse the query, read the font, and render alone. 4 call the image route on the memory store (ADR-0203). |
| `src/sync-server/test/reactions-api.test.ts` | 10 | Nothing. 7 run the update check and the renderer alone. 3 call the sticky, workshop, and image routes on the memory store (ADR-0206). |
| `src/sync-server/test/board-report-api.test.ts` | 5 | Nothing. 3 parse the query and read the route table. 2 call the report route on the memory store (ADR-0208). |
| `src/sync-server/test/live-awareness.test.ts` | 6 | Nothing. 3 run the awareness filter alone. 3 start a server on the memory store with two members (ADR-0209). |
| `src/sync-server/test/voice-icons.test.ts` | 4 | Nothing. 3 run the awareness filter alone on the `voice` field and the full name. 1 starts a server on the memory store and checks the relayed spot, the self message, and a dropped email-shaped `given_name` (ADR-0218, ADR-0239). |
| `src/sync-server/test/snapshots-api.test.ts` | 12 | Nothing. 5 run the memory store, the compare query, and the route table. 7 call the snapshot routes on the memory store (ADR-0210). |
| `src/sync-server/test/snapshot-store.test.ts` | 2 | PostgreSQL (ADR-0210) |
| `src/sync-server/test/version.test.ts` | 4 | Nothing. 2 read `product.yml` and `APP_COMMIT`. 2 start a server (0000213). |
| `src/sync-server/test/restore-epoch.test.ts` | 5 | 1 checks the epoch rule alone. 3 start a server on the memory store, and 1 runs on PostgreSQL (ADR-0214). |
| `src/sync-server/test/board-guests.test.ts` | 9 | Nothing. 3 check the guest rules alone. 6 run a server on the memory stores with a memory directory (ADR-0231). |
| `src/sync-server/test/invite-delivery.test.ts` | 15 | Nothing. 2 check the user name and the account rules alone. 13 run the invite routes on the memory store with a memory directory and a recording mailer (ADR-0232). |
| `src/sync-server/test/account-setup.test.ts` | 12 | Nothing. 1 checks the username rule alone. 11 run the set-up routes on the memory store with a memory directory and a recording mailer (ADR-0233, ADR-0235). |
| `src/sync-server/test/items-api.test.ts` | 7 | Nothing. They run in memory (ADR-0240). |
| `src/sync-server/test/connector-layout-api.test.ts` | 4 | Nothing. They run in memory (ADR-0243, ADR-0246). |
| `src/sync-server/test/search-tags-api.test.ts` | 4 | Nothing. They run in memory (ADR-0249, ADR-0250). |
| `src/sync-server/test/file-types.test.ts` | 6 | Nothing. They check the magic bytes, the metadata strip, the file name, and the disposition (ADR-0252). |
| `src/sync-server/test/link-fetch.test.ts` | 6 | Nothing. A local server and a fake resolver stand in for the web. They cover private and mapped addresses, redirects, the timeout, the caps, and text-only previews (ADR-0253). |
| `src/sync-server/test/board-file-store.test.ts` | 2 | 1 runs on PostgreSQL, and 1 runs the memory store (ADR-0252). |
| `src/sync-server/test/rich-content-api.test.ts` | 5 | Nothing. They run in memory with a fake link fetcher (ADR-0252 to ADR-0255). |
| Total | 874 | 129 need PostgreSQL, and 10 need Keycloak |

`test/tokens.ts` makes a local RS256 key pair through `createTestKeys()`. Every test signs its tokens with it, and the server trusts only that key. No test calls Keycloak. The package exports the helper as `@event-storming/sync-server/testing`. It exports the fake proximity service of `test/fakeProximityService.ts` as `@event-storming/sync-server/testing/proximity`.

`test/pg.ts` reads `TEST_DATABASE_URL`. Without it, the database suites skip and log a warning. When the `CI` variable exists and `TEST_DATABASE_URL` is missing, the suite throws, so CI cannot skip it. `resetDatabase` drops all ten tables, so point the variable at a throwaway database.

`vitest.config.ts` gives tests and hooks 120 s, and `PATIENCE_MS` gives a wait 60 s, so a paused database fails no test (ADR-0160). It also sets `fileParallelism: false`. Several files reset the one test database, so the files run one at a time.

## Counts

| Kind | Cases |
|------|-------|
| Unit | 219 |
| Integration | 636 |
| End-to-end | `src/e2e`, shared with `canvas-web`. `agents.spec.ts` covers agent tokens. `presence-history.spec.ts` covers presence and history. `phases-notes.spec.ts` covers workshop formats, pain points, and notes. `chat.spec.ts` covers chat. `voice.spec.ts` covers voice through the proximity service. |

The unit cases are the 14 token verifier cases, the 23 memory store cases, the card preview case, `isValidCanvasId`, and `isAllowedOrigin`. They also hold the 9 name and registry cases, the 19 history recorder cases, and the 9 chat number cases of `proximity-chat.test.ts`. The settings case of `proximity.test.ts` and the 16 tutorial progress check and memory store cases count as unit cases too. So do the 3 configuration manifest cases (ADR-0064) and the 4 message pace cases with a fake clock. The 10 team token memory store cases count as unit cases as well (ADR-0194). So do the 29 expiry choice and memory store cases, and the `openapi.yaml` case of `team-token-required.test.ts` (ADR-0197). The 2 update check cases of `batch-moves.test.ts` count as unit cases (ADR-0202). So do the 5 query, font, and render cases of `board-image-api.test.ts` (ADR-0203). The 6 update check cases and the render case of `reactions-api.test.ts` count as unit cases too (ADR-0206). So do the 3 query and route table cases of `board-report-api.test.ts` (ADR-0208). The 5 store, query, and route table cases of `snapshots-api.test.ts` count as unit cases too (ADR-0210). So does the epoch rule case of `restore-epoch.test.ts` (ADR-0214). The 3 memory store rename cases, the registry rename case, and the 2 version reading cases count as unit cases too (ADR-0215). So do the 6 memory store cases of `conversation-store.test.ts` (ADR-0216). The username rule case of `account-setup.test.ts` counts as a unit case too (ADR-0234). Every other case counts as integration (ADR-0075).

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
| REQ-001 AC-1 (0000007) store | integration | Issue returns an `esa_` secret, and the table holds only its 32-byte SHA-256 hash. `verify` refuses an expired, revoked, other-canvas, or near-miss secret. Both stores. |
| REQ-001 AC-1 (0000007) routes | integration | The owner lists none, issues one with a 90-day expiry, lists it with no secret, and revokes it. A bad body gets `invalid-body`, a large one `body-too-large`. |
| REQ-001 AC-2 (0000007) | integration | The 21st active token gets `token-limit`. An editor gets `not-owner` and an agent token `human-only` on all three routes, and `not-member` on the sharing routes. |
| REQ-001 AC-3 (0000007) | integration | An editor token joins Yjs read-write and a viewer token read-only. Revocation closes its connections within 1 s. A revoked token stays refused after a restart. |
| REQ-002 AC-1 (0000007) | integration | An editor agent token lists, adds, reads, patches, and deletes. A Yjs client sees each write with p95 below 200 ms over 100 writes. |
| REQ-002 AC-2 (0000007) | integration | A viewer token gets `read-only`. Bad bodies get `invalid-sticky` or `body-too-large`, and a bad file `invalid-canvas-file`. The canvas stays unchanged. |
| REQ-002 AC-3 (0000007) | integration | Export, then import into a canvas that holds 1 of 3 ids, gives `{imported: 2, skipped: 1}`. Every routed method and path appears in both OpenAPI files and in `docs/agent-api.md`. |
| REQ-003 AC-1 (0000007) | integration | A stream opens with the header or the subprotocol list (ADR-0157) and gets a snapshot in `listStickies` order |
| REQ-003 AC-2 (0000007) | integration | A browser add, a REST agent edit, and a Yjs agent delete arrive in order with their actors, with p95 below 200 ms |
| REQ-003 AC-3 (0000007) | integration | Revocation and member removal close streams with 4401 within 1 s. A message over 1 MiB closes with 1009. A ping gets a pong. |
| REQ-003 refusals (0000007) | integration | A missing token, a token of another canvas, a non-member, an unknown canvas, and a foreign origin get their codes. No log line holds the token. |
| REQ-004 AC-1 (0000007) | integration | Five forged updates and an offline SyncStep2 edit get `invalid-update`. The live document, the store, and a peer stay unchanged. |
| REQ-004 AC-3 (0000007) | integration | A canvas with stored bad data loads, valid edits pass, and the check stays below 5 ms p95 at 2,000 stickies |
| REQ-001 AC-1 (0000009) | unit and integration | A person reads the `preferred_username`, cut to 64 characters, or "Person " and 8 subject characters. A lone person sees only their own name, and no push or log holds the email. |
| REQ-001 AC-2 (0000009) | unit and integration | Two connections or streams of one actor give one entry. Persons sort first, then agents, by name and id. An agent stream joins and leaves within 500 ms, with p95 below 500 ms over 50 joins. |
| REQ-001 AC-3 (0000009) | unit and integration | A REST caller stays present at 59 s and leaves at 61 s. A second call restarts the 60 s. An awareness state that claims a name changes no entry. |
| REQ-003 AC-1 (0000009) | unit and integration | Each add, update, and delete gives one entry with its actor and excerpt. A load or an unknown actor gives none. A Yjs edit with no event stream open still records, with the verified name. |
| REQ-003 AC-2 (0000009) | unit and integration | Updates within 5 s merge, and later ones split. A delete never merges. Both stores keep at most 10,000 entries per canvas (0000018 trims every 100 inserts). The history push reaches another provider within 2 s at p95. |
| REQ-001 AC-1 (0000018) | unit | A 50-frame drag behind a slow store gives 2 writes and one entry with the last text. A gap over 5 s and a second actor keep their own entries. Each case matches the result with no coalescing. |
| REQ-001 AC-2 (0000018) | unit | 1,005 adds behind a slow store keep 1,000 entries. `history-dropped` logs `dropped: 1`, then `dropped: 5` at the drain. A later add records again. |
| REQ-001 AC-3 (0000018) | integration | The Postgres store holds 10,000 rows, trims to 9,901 on the next insert, and returns to 10,000 after 99 more. A new store trims on its first insert. |
| REQ-003 AC-3 (0000009) | unit and integration | A failed write logs the canvas id and the code, and the edit still reaches every client. History on PostgreSQL survives a restart. Migration 004 adds the table, its checks, and its index. |
| REQ-004 AC-1 (0000009) | integration | A new canvas returns an empty history and lists the lone caller as present |
| REQ-004 AC-2 (0000009) | integration | Paging walks 120 entries in pages of 50, 50, and 20 with no repeat. A bad `before` or `limit` gets `invalid-query`. |
| REQ-004 AC-3 (0000009) | integration | Both routes match the access checks of the sticky routes and never send an email |
| REQ-001 AC-3, REQ-003 AC-2 (0000010) | integration | Over Yjs, the phase "storming", a `colour` key in the `canvas` root, a new root `notes`, list content in `canvas`, a 501-character note, and a number note get `invalid-update`. The peer stays unchanged. Phase `software-design` and a 500-character note pass. |
| REQ-004 AC-1 (0000010) | integration | An editor agent reads `big-picture`, sets `process-modelling`, and a browser sees it. A viewer gets `read-only`. The phase routes give the 401, 403, and 404 answers of `GET /stickies`. Bad `PUT` bodies get `invalid-body`. |
| REQ-001 AC-2 (0000010) | integration | A phase change reaches another browser with p95 below 200 ms over 50 changes |
| REQ-004 AC-2 (0000010) | integration | `kind=hotspot` lists only hotspots. A bad or repeated `kind` gets `invalid-query`. |
| REQ-004 AC-3 (0000010) | integration | A `POST` note shows in the answer, a `PATCH` of "" clears it, and bad notes get `invalid-sticky` |
| REQ-003 AC-3 (0000010) | integration | Export writes version 2 with the phase and notes, and import restores both |
| REQ-004 events (0000010) | integration | A note-only `PATCH` sends `sticky.updated` with `changes: { note }` on the event stream. A cleared note sends `note: ""`. |
| REQ-001 (0000019) | integration | A sticky with 500 text and 500 note characters, each escaped as `\uXXXX`, posts with 201 and patches with 200. A sticky body of 8,193 bytes gets `body-too-large`. A token body of 4,097 bytes also gets `body-too-large`. |
| REQ-001 AC-1 (0000038) | unit | A failed progress `get` or `put`, or a failed history `page`, logs one `storage-error` line with the pg code and throws the same error |
| REQ-001 AC-2 (0000038) | unit | That line holds only `event`, `canvasId`, and `code`, and never the subject, the record, or the message |
| REQ-001 (0000040) | unit | One sweep drops 1,000 expired canvases and keeps a live one. Idle senders leave memory, and the send limit holds. A cursor from a dropped canvas finds the next message (ADR-0054). |
| REQ-001 (0000048) | unit | The manifest `Environment` input and the interface contract table name the 9 settings that `src/` reads, and no other (ADR-0064). |
| REQ-001 (0000141) | integration | `test/events.test.ts`: a token in the URL gets 401. A token in the subprotocol list opens the stream, and the answer names `event-storming.v1` only (ADR-0157). |
| REQ-001 (0000049) | integration | `test/events.test.ts`: the expiry test signs 900 ms into a clock second with a 2 s token. It checks the token has over 900 ms of life, then expects the 4401 close (ADR-0065). |
| REQ-002 (0000061) | integration | `test/canvas-api.test.ts`: a sticky stored under an upper-case key answers get, patch, and delete by its id in either case. The get answer carries the stored key (ADR-0077). |
| REQ-001 (0000064) | integration | `test/canvas-api.test.ts`: a post at the edge answers 201. A post or patch past 1e8 gets `invalid-sticky`, and a far import gets `invalid-canvas-file` (ADR-0080). |
| REQ-001 (0000065) | unit, integration | `test/history.test.ts`: `excerptOf` cuts at 80 code points, then swaps each U+0000 for U+FFFD. `test/history-store.test.ts`: the PostgreSQL store appends and merges such an excerpt (ADR-0081). |
| REQ-002 (0000065) | integration | `test/tutorial-progress-api.test.ts`: a progress body with U+0000 in a string or key, or nested 32 levels or more, gets `invalid-body` and stores nothing (ADR-0081). |
| REQ-001 (0000068) | unit, integration | `test/access.test.ts`: an invite with the member's current role reports `unchanged` on both stores. `test/api.test.ts`: the route answers 200 and closes nothing (ADR-0084). |
| REQ-002 (0000068) | integration | `test/events.test.ts`: a role change keeps the event stream open and it still gets `sticky.added`. A removal closes it with 4401 (ADR-0084). |
| REQ-001 (0000069) | integration | `test/api.test.ts`: an owner with no stored email invites their own verified address and gets 409 `is-owner`, with no invite stored (ADR-0085). |
| REQ-002 (0000069) | unit, integration | `test/access.test.ts`: a verified connect fills an empty member email on both stores. An unverified or over-long email leaves it alone (ADR-0085). |
| REQ-001 (0000070) | integration | `test/agent-tokens.test.ts`: both stores refuse names of spaces, zero-width, filler, or combining characters, and issue Latin, CJK, Arabic, and emoji names. `test/agent-api.test.ts`: the route answers 400 `invalid-body` (ADR-0086). |
| REQ-001 (0000071) | integration | `test/import-sync.test.ts`: an offline import of 3,000 stickies syncs on reconnect with no 1009 close. A raw frame of 16 MiB plus one byte closes with 1009 (ADR-0087). |
| REQ-001 (0000072) | unit | `test/history.test.ts`: after another actor restores a deleted sticky, the deleter's edit gets its own `update`. The delete keeps its excerpt and time (ADR-0088). |
| REQ-001 AC-1 (0000082) | integration | `test/chat-api.test.ts`: 500 emoji escaped as `\uXXXX` take over 6,000 bytes, and the route answers 201 (ADR-0098). |
| REQ-001 AC-2 (0000082) | integration | `test/chat-api.test.ts`: a chat body over 8,192 bytes gets 400 `body-too-large` (ADR-0098). |
| 0000207 row 3 | integration | `test/chat-api.test.ts`: agent posts reach the space of the canvas, a read numbers people's messages too, and a person's post gets `forbidden`. A point past 1e9 goes clamped. Without the service, or while it is down, both routes answer 503 (ADR-0213). |
| 0000207 row 3 | unit | `test/proximity-chat.test.ts`: numbers keep their order and value, and an agent's post lists after people's earlier messages. One counter serves every canvas, dropped messages and idle canvases lose their numbers, faults map to their codes, and the limits match the service (ADR-0213). |
| REQ-001 AC-1 (0000083) | integration | `test/api.test.ts`: an invite email of 254 characters that lower-cases to 264 gets 400 `invalid-email` (ADR-0099). |
| REQ-001 AC-2 (0000083) | unit, integration | `test/access.test.ts`: on both stores, a verified email that lower-cases past 254 characters claims the canvas with no stored email (ADR-0099). |
| REQ-001 AC-1 (0000084) | integration | `test/tutorial-progress-api.test.ts`: a lone surrogate in a string or key gets 400 `invalid-body` and stores nothing. An emoji saves (ADR-0100). |
| REQ-001 AC-2 (0000084) | integration | `test/agent-tokens.test.ts`: both stores refuse a name with a lone surrogate and issue an emoji name (ADR-0100). |
| REQ-001 (0000114) | integration | `test/agent-tokens.test.ts`: issue refuses a name that holds `@`, and the caller resolver hides a stored one. `test/agent-api.test.ts`: the route answers 400 `invalid-body` (ADR-0130). |
| REQ-001 (0000116) | unit | `test/proximity-chat.test.ts`: an empty canvas answers the counter of every canvas as its cursor, and its first `seq` exceeds it (ADR-0132, ADR-0213). |
| REQ-001 (0000118) | integration | `test/presence-history-api.test.ts`: a viewer agent refused with `forbidden` and `read-only` does not appear in presence (ADR-0134). |
| REQ-001 AC-1 (0000086) | integration | `test/events.test.ts`: a sticky map written over Yjs with `note: ""` arrives in `sticky.added` with no note, equal to `GET /stickies/{id}` (ADR-0102). |
| REQ-001 AC-2 (0000086) | integration | `test/events.test.ts`: a sticky with a note arrives in `sticky.added` with that note (ADR-0102). |
| REQ-001 AC-1 (0000087) | integration | `test/sync-server.test.ts`: a memory-mode canvas stores, unloads, and loads again with its sticky and phase (ADR-0103). |
| REQ-001 AC-2 (0000087) | integration | `test/sync-server.test.ts`: a new memory-mode canvas loads empty with one `canvas-loaded` log of 0 bytes (ADR-0103). |
| REQ-001 AC-1 (0000089) | unit | `test/history.test.ts`: a kind change by the same actor within 5 s gives the merged entry the later kind, in the store and the push (ADR-0105). |
| REQ-001 AC-2 (0000089) | unit, integration | `test/history.test.ts` and `test/history-store.test.ts`: a merge sets the kind in the memory store and in PostgreSQL (ADR-0105). |
| REQ-001 AC-1 (0000091) | integration | `test/canvas-api.test.ts`: a post or patch with a lone surrogate gets `invalid-sticky`, and the canvas holds no change (ADR-0107). |
| REQ-001 AC-1 (0000092) | integration | `test/tutorial-progress-api.test.ts`: a `start.stickies` item that is not an object gets `invalid-body` and stores nothing. A list of objects saves (ADR-0108). |
| REQ-001 AC-1 (0000093) | integration | `test/tutorial-progress-api.test.ts`: a step id of 64 emoji and an event name of 32 emoji save. One more emoji in either gets `invalid-body` (ADR-0109). |
| REQ-001 AC-1 (0000094) | unit, integration | `test/access.test.ts`: on both stores, a re-invite lists the email after a later invite, with its new role (ADR-0110). |
| REQ-001 AC-1 (0000098) | unit | `test/auth.test.ts`: a username of 256 letters or 128 emoji stays whole, and the person name keeps its first 64 code points (ADR-0114). |
| REQ-001 AC-1 (0000099) | integration | `test/main.test.ts`: with no `DATABASE_URL` and a bad `PROXIMITY_URL`, the server exits 1 with `storage-unavailable` and no `proximity-config-invalid` line (ADR-0115). |
| REQ-001 AC-1 (0000105) | integration | `test/main.test.ts`: `PORT=abc` and `PORT=70000` each exit 1 with one `port-config-invalid` line (ADR-0121). |
| REQ-001 AC-2 (0000105) | integration | `test/main.test.ts`: a busy port exits 1 with one `listen-failed` line that holds `EADDRINUSE` (ADR-0121). |
| REQ-001 AC-1 (0000108) | integration | `test/api.test.ts`: an email of 135 code points and 264 UTF-16 units gets an invite. A member path of 200 emoji gets 404, and 256 emoji get `invalid-subject` (ADR-0124). |
| REQ-001 AC-2 (0000108) | unit | `test/auth.test.ts`: a token `sub` of 255 emoji passes, and 256 fail (ADR-0124). |
| REQ-001 AC-1 (0000112) | integration | `test/sync-server.test.ts`: POST, PUT, DELETE, OPTIONS, and HEAD on `/health` answer 404 `not-found` as JSON (ADR-0128). |
| REQ-001 AC-1 (0000130) | integration | `test/events-stop.test.ts`: an admission that resolves after `stop()` starts gets no snapshot, and `stop()` resolves within 2 s (ADR-0145). |
| REQ-001 AC-1 (0000133) | integration | `test/access-recheck.test.ts`: a pending sticky of a removed editor gets `forbidden`, and one of an editor made a viewer gets `read-only` (ADR-0149). |
| REQ-001 AC-2 (0000133) | integration | `test/access-recheck.test.ts`: a pending sticky of a revoked agent token gets `invalid-token` (ADR-0149). |
| REQ-001 AC-3 (0000133) | integration | `test/access-recheck.test.ts`: a pending progress write of a removed member gets `forbidden`. `test/chat-api.test.ts`: a pending chat post of a revoked agent token gets `invalid-token` and posts nothing (ADR-0149, ADR-0213). |
| REQ-001 AC-1 (0000135) | integration | `test/user-limits.test.ts`: a canvas of 20,000 stickies refuses REST adds, imports, and a Yjs update. Edits and deletes pass (ADR-0151). |
| REQ-001 AC-2 (0000135) | unit and integration | `test/user-limits.test.ts`: both access stores refuse a claim past the owner cap, also when claims run together |
| REQ-001 AC-3 (0000135) | unit and integration | `test/user-limits.test.ts`: the call limit spans both API handlers, and writes have a lower limit |
| REQ-001 AC-1 (0000134) | integration | `test/awareness-limits.test.ts`: peers get the `heartbeat` number and the server's `user` stamp, and no unknown field (ADR-0150, ADR-0209). |
| REQ-001 AC-2 (0000134) | integration | `test/awareness-limits.test.ts`: a member cannot add, change, or remove another client, and a reconnect keeps its id (ADR-0150). |
| REQ-001 AC-1 to AC-3 (0000144) | unit and integration | `test/message-pace.test.ts`: a flood runs at the set pace and loses no edit, while another person stays fast. The socket pauses. A server stop, a close, and a removed member each end the waits (ADR-0161). |
| REQ-001 AC-3 (0000134) | unit and integration | `test/awareness-limits.test.ts`: a flood passes 40 updates in 10 s and logs once per window. The echo then returns (ADR-0150). |
| REQ-001 AC-1 and AC-2 (0000206) | unit and integration | `test/live-awareness.test.ts`: the filter keeps a checked cursor and edit, drops a bad field alone, and stamps the verified name and the edit start. A peer gets them over a real server, and the sender gets the `edit-start` push (ADR-0209). |
| REQ-001 AC-4 (0000206) | unit and integration | `test/live-awareness.test.ts`: a lock ends with the edit, a removed state, a closed link, or 12 s of quiet (ADR-0209). |
| REQ-004 AC-1 (0000206) | integration | `test/live-awareness.test.ts`: another member's `PATCH` and `DELETE` on a held sticky answer 423 `sticky-locked` with the holder's name, and the holder's own `PATCH` passes (ADR-0209). |
| REQ-001 AC-1 (0000142) | integration | `test/oversized-body.test.ts`: the import and invite routes answer 400 to an oversized body, declared or chunked, ten times each (ADR-0159). |
| REQ-001 AC-2 (0000142) | integration | `test/oversized-body.test.ts`: the drain stops at its byte limit, at its time limit, and when the client leaves (ADR-0159). |
| REQ-001 AC-1 and AC-2 (0000154) | unit, integration | `test/access.test.ts`: on both stores, a new-only invite creates an invite for a new email, and answers `already-shared` for a member or a pending invite. `test/api.test.ts`: an editor invites a new email, and gets 409 `already-shared` for anyone on the board (ADR-0170). |
| REQ-001 AC-3 (0000154) | integration | `test/api.test.ts`: a viewer's invite gets 403 `not-editor`, and an editor's withdraw or remove gets 403 `not-owner` (ADR-0170). |
| U2 (0000183) | unit and integration | `test/team-agent-tokens-store.test.ts`: on both stores, `issueTeam` returns the secret once with no canvas, refuses bad input, and stops at 20 active team tokens. `verify` grants only the boards the token created. `addCanvas` refuses a canvas token, a revoked token, and a full token. `listAll`, `revokeAny`, and `revokeCreatedBy` cover both scopes. No log line holds a secret, and the row holds the 32-byte hash (ADR-0194). |
| U3 (0000183) | integration | `test/team-agent-tokens-api.test.ts`: Owners and Admins list, issue, and revoke tokens, and Members and agent tokens get 403. A revoke closes the token's connections and streams on each board within 1 s. A team token creates a board its issuer owns, reaches no other board, and never holds owner rights. The board and owner caps answer 409. Removing the issuer revokes their team tokens (ADR-0194). |
| U3 (0000183) | integration | `test/sticky-batches-api.test.ts`: a batch answers 201 with the caller as author and one batch id, and lays out right of the board's events. A viewer, a bad batch, an oversized body, and a full canvas write nothing. A batch of 200 counts as 10 writes, and a Yjs client gets it in one update (ADR-0194). |
| U3 (0000185) | integration | `test/team-agent-tokens-api.test.ts`: every board member reads the active team tokens of the board, with no secret and no canvas token. A non-member, an agent, and an unknown board get refusals (ADR-0195). |
| U1 (0000201) | integration | `test/agent-tokens.test.ts` and `test/team-agent-tokens-store.test.ts`: on both stores, the lists hold active tokens and tokens that expired in the last 90 days, each with its status. `renew` gives a new secret and expiry on the same row and keeps the boards. The old secret stops, a regenerate counts against the limit, a revoke clears an expired token, and no log holds a secret (ADR-0211). |
| U2 (0000201) | integration | `test/agent-api.test.ts` and `test/team-agent-tokens-api.test.ts`: the board owner and team Owners and Admins rotate tokens with a new secret once. The old secret gets 401, its stream closes within 1 s, and a bad body, a revoked token, a Member, and an agent get refusals (ADR-0211). |
| U4 (0000185) | unit and integration | `test/access.test.ts`: on both stores, `releaseClaim` deletes a board that its owner alone holds and keeps any other board. `test/team-agent-tokens-api.test.ts`: a revocation or a full token between the claim and the record leaves no board, on memory and on PostgreSQL (ADR-0195). |
| REQ-002 (0000191) | integration | `test/sticky-batches-v2-api.test.ts`: one batch writes lanes, stickies, a frame, and connectors, and answers with each key and the batch id. An unknown lane or a connector to a missing sticky gets 400 `invalid-batch` and writes nothing. Every object counts against the write limit. The deprecated `pivotalLabel` marks a sticky pivotal on create and patch, and keeps no text (ADR-0198). |
| REQ-003 (0000193) | integration | `test/format-api.test.ts`: `GET` and `PUT /format` read and set the workshop format, and a viewer gets 403 `read-only`. A bad body gets 400 `invalid-body`. The deprecated `/phase` routes set the same value, and the canvas list holds `format` and `phase` (ADR-0198). |
| REQ-003 (0000191) | integration | `test/agent-names.test.ts`: an agent's sticky or batch write records its token name in the people root. A read records nothing. The export leaves out the author and the people (ADR-0197). |
| REQ-005 AC-5 (0000191) | unit and integration | `test/team-token-required.test.ts`: a board token gets 403 `team-token-required` on the board list and create routes. A person still gets 403 `team-token-only`, and a person-only route refuses a board token with 403 `human-only`. `openapi.yaml` lists the new code (ADR-0197). |
| REQ-007 (0000191) | integration | `test/arrange-api.test.ts`: `POST /arrange` answers 200 with the counts and leaves no overlaps. A viewer gets 403 `read-only`, a bad body gets 400 `invalid-body`, and a Yjs client gets the tidy in one update (ADR-0197). |
| REQ-008 (0000191) | unit and integration | `test/token-expiry.test.ts`: the eleven choices run from 6 hours to 12 months with 7 days as the default. The store maps hours, a named choice, and days to an end time, and refuses a bad expiry. Both token routes take each field and answer 400 `invalid-body` to a bad one (ADR-0197). |
| E2E | end-to-end | `src/e2e/tests/*.spec.ts` sign in through Keycloak and drive the server through `canvas-web` |
| REQ-003 (0000197) | unit and integration | `test/board-image-api.test.ts`: the image query takes each option and refuses a bad value with 400 `invalid-query`. The Inter metrics measure text. A PNG holds the board name and shrinks to the largest side. The route answers a PNG, an SVG with the dashed pivotal line, a frame, a lane, and chosen stickies, and 404 for one the board lacks. A viewer token reads it, a stranger gets 403, and the 11th render in a minute gets 429 (ADR-0203). |
| REQ-002 (0000196) | unit and integration | `test/board-report-api.test.ts`: the report query defaults to Markdown, reads CSV, and refuses another format or a repeated key with 400 `invalid-query`. The route answers the Markdown report and the CSV with a defused formula. A viewer token reads it, a stranger gets 403, and a bad format gets 400 (ADR-0208). |
| REQ-002 and REQ-003 (0000198) | unit and integration | `test/snapshots-api.test.ts` and `test/snapshot-store.test.ts`: the stores list newest first, refuse a save past 50, and let an automatic save replace the oldest automatic one. An owner and an editor save, and a viewer gets 403 `read-only`. A snapshot reads back as JSON, an image, a report, and a canvas file. Compare lists the changes. The saver or the owner deletes. A step change saves one automatic snapshot, and a snapshot holds no ballot of an open vote (ADR-0210). |
| U1, U4, and U5 (0000204) | unit and integration | `test/reactions-api.test.ts`: a person changes only their own reactions, and an owner can't clear another's. The check refuses a viewer, a bad entry, and a REST change, and only an owner hides the reactions. The sticky routes give the counts by emoji, and the image draws the pills unless the include list leaves them out. While the owner hides them during an open vote, the routes and the image show none. A PNG draws vector marks, and an SVG writes the emoji (ADR-0206). |
| REQ-003 and REQ-004 (0000192) | integration | `test/batch-moves.test.ts`: the update check lets the server record moves and lets a live connection only delete a record. `POST /arrange` answers a batch id that the History panel lists, and a person's undo puts the board back. `POST /pivotal-events` makes room across lanes, and one undo takes the event and its moves back (ADR-0202). |
| REQ-001 to REQ-003 (0000229) | unit and integration | `test/account-setup.test.ts`: the set-up routes answer only a person in set-up. The check answers format, taken, or available, 30 times a minute. A free name saves and ends set-up. A held name, or one taken after the check, answers 409 `username-taken`. An address of another account answers 409 `email-unavailable`. A changed address turns unverified, gets its link, ends the sessions, and its invites become memberships (ADR-0233, ADR-0235). |

## Gaps

- No test checks the `connected` and `disconnected` log lines.
- No test covers a failed stop in `src/main.ts`.
- No test covers a crash, so the loss of up to 2 s of edits stays unmeasured.
- No test covers a key set that stays out of reach. The unit tests use a local key set only.
- No test covers `api-error` or `auth-error`.
- No test covers a slow event stream reader or a store failure on the canvas routes.
- No test covers `history-push-failed`. A store test covers a failed history page read, but no route test does.
- No test covers a phase change on the event stream. The design defers phase events, so readers call `GET /phase`.
