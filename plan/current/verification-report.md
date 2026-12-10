---
title: "Verification report - 0000009-presence-history"
summary: "P3 execution verification of presence and history. The agent ran the real sync server, canvas-web, the MCP bin, Keycloak, PostgreSQL, and a browser. 15 criteria pass. One clause is not-verifiable."
---
# Verification report - 0000009-presence-history

Date: 10 Dec 2026, 12:44 to 12:56 UTC. Branch head at the end: `70ff9f3`.

## What ran and how

| Process | How it started | Settings |
|---------|----------------|----------|
| PostgreSQL 16 | Already running on `127.0.0.1:54329` | The agent created database `verify0009` and dropped it at the end |
| Keycloak 26 | Already running in Docker on port 8080 | Test users alice, bob, and carol. Each token holds an `@example.test` email. |
| sync-server | `tsx src/main.ts` in `src/sync-server` | `PORT=1280`, `DATABASE_URL` on `verify0009`, `OIDC_ISSUER`, `OIDC_JWKS_URL`, `ALLOWED_ORIGINS=http://127.0.0.1:5180` |
| canvas-web | `vite --port 5180 --strictPort --host 127.0.0.1` | `VITE_SYNC_URL=ws://127.0.0.1:1280`, `VITE_OIDC_AUTHORITY` on Keycloak |
| Counting proxy | A Node HTTP proxy in script `b.mts` on port 1291 | It counts requests that reach the sync server |
| MCP server | `node src/agent-mcp/bin/event-storming-mcp.mjs` through a tee wrapper | Started by the SDK `StdioClientTransport`. The wrapper copies stdout and stderr to files. |
| Browser | Playwright Chromium, headless, `deviceScaleFactor` 1 | Real Keycloak sign-in through the login form as alice |
| Yjs clients | `HocuspocusProvider` in Node | alice's OIDC token or an agent token |

The server log shows migrations `001` to `004` applied and storage `postgres`. Keycloak and PostgreSQL restarted after a worker restart before the run. The agent waited for Keycloak to answer before it started.

Commits `3e1a74f` to `70ff9f3` landed during the run. They touch `presence.ts`, `canvasApi.ts`, `historyApi.ts`, and `session.ts`. The agent restarted the server at 12:49 on the new code. It then ran `b.mts`, `b3.mts`, and `c1.mts` again on a fresh `verify0009`. Every result below comes from code at `70ff9f3`. Vite reloaded the browser code before the browser run.

Scripts and raw output sit in `/tmp/claude-0/s/254905690561/scratchpad/verify9/`. Files `a.json`, `b.json`, `b2r.json`, `b3.json`, `c1.json`, `c2.json`, and `d.json` hold the evidence. Screenshots `a-*.png` show the toolbar and panel. Folder `run1/` holds the first run on the older code. The agent stopped every process it started, by process group, at the end.

## Results

| Criterion | Outcome | Key evidence |
|-----------|---------|--------------|
| REQ-001 AC-1 lone person | verified | List held 1 item `alice`, 0 badges. 0 emails in 471 frames, 4 route bodies, the page, and the server log. |
| REQ-001 AC-1 fallback name | not-verifiable | Every Keycloak test user holds `preferred_username`. No user gives the "Person 01234567" path. |
| REQ-001 AC-2 agents join and leave | verified | Order `alice`, then `Summariser` with `Agent`. Join p95 11.47 ms over 50 joins. Leave p95 7.89 ms, max 14.45 ms. |
| REQ-001 AC-3 REST caller stays 60 s | verified | Present at 59.9 s, gone at 60.1 s. A second call at 30.0 s kept it to 89.8 s, gone at 90.1 s. No `Mallory` item. |
| REQ-002 AC-1 empty panel | verified | Route gave `200 {"entries":[],"next":null}`. Panel read "No changes yet" with 0 "Load older" buttons. |
| REQ-002 AC-2 rows, paging, live | verified | 50, 100, then 120 rows, newest first, button gone. Live entry p95 228.92 ms over 40 samples. |
| REQ-002 AC-3 agent in presence and history | verified | `Summariser Agent` in the list. Top row `Summariser`, `Agent`, `added`, `Order placed` after 23.7 ms. |
| REQ-003 AC-1 one entry per change | verified | 4 rows: agent `add`, then alice `update`, `update`, `delete`. Excerpts 80 characters. Loads added 0 rows. |
| REQ-003 AC-2 merge and cap | verified | 40 updates over 3,034 ms gave 1 `add` row. 6 s later a second row. 10,005 inserts left exactly 10,000 rows. |
| REQ-003 AC-3 restart and failed write | verified | Same 3 entries after a restart. A refused insert logged `history-write-failed` with code `P0001`. The edit still arrived. |
| REQ-004 AC-1 empty history, lone caller | verified | `200 {"entries":[],"next":null}`. Presence held 1 actor: `agent`, the token id, `Reader`. |
| REQ-004 AC-2 paging | verified | Pages of 50, 50, and 20, 120 unique ids, strictly descending, last `next` null. 5 bad queries gave `400 invalid-query`. |
| REQ-004 AC-3 access checks | verified | Owner, member, and agent 200. Missing, bad, or revoked token `401 invalid-token`. Non-member `403 forbidden`. Unknown canvas `404`. 0 emails in 18 bodies. |
| REQ-005 AC-1 MCP empty history | verified | `get_history` gave `{"entries":[],"next":null}`. `list_presence` gave 1 actor, `agent` `Summariser`. |
| REQ-005 AC-2 MCP paging | verified | Pages `A1`, `P3`, then `P2`, `P1`, last `next` null. Both tools carry `readOnlyHint: true`. `get_history` carries the untrusted note. |
| REQ-005 AC-3 MCP bad input and revoked token | verified | 3 bad inputs gave `-32602` errors with 0 new proxy requests. Revoked token gave `401 invalid-token` on both tools. Token count 0. |

## Non-functional requirements

| NFR | Outcome | Measured |
|-----|---------|----------|
| Presence change to browser, p95 below 500 ms | verified | Join p95 11.47 ms, median 7.80 ms, max 13.11 ms over 50 samples. Leave p95 7.89 ms over 50 samples. |
| History entry to browser, p95 below 2 s | verified | p95 228.92 ms, median 161.02 ms, max 255.84 ms over 40 samples. One more sample read 23.7 ms. |
| A failed history write never blocks an edit | verified | A Yjs watcher saw the edit after 3 ms. REST read the sticky with 200. The table held 0 rows for that canvas. |
| At most 10,000 entries per canvas, drags merge | verified | 10,000 rows, ids 170 to 10,169, oldest excerpt `K5`. One drag wrote one row. |
| History and presence hold no email | verified | 0 `@example.test` in browser frames, route bodies, page HTML, MCP output, REST bodies, and the server log |
| Names from verified data only | verified | An awareness name `Mallory` on two of alice's connections changed no list item |

## Detail per criterion

### REQ-001 AC-1: a lone person sees only their own name

- Method: script `a.mts`. Alice signed in on a new canvas in Chromium.
- The list named "People on this canvas" held 1 item with text `alice` and 0 `.agent-badge` elements. Screenshot `a-lone.png`.
- The page recorded 471 WebSocket frames over the run. None held `@example.test`.
- The 4 presence and history route responses held no email. Nor did the page HTML or the 592-line server log.
- The fallback clause is `not-verifiable`. Alice, bob, and carol each carry `preferred_username`. Keycloak sets it from the username, so no test user lacks it. A run would need a changed realm.

### REQ-001 AC-2: agents join and leave with a badge

- Method: an editor token named `Summariser`. Node opened and closed its event stream 50 times.
- A `MutationObserver` in the page stamped each change to the list. The script compared the stamp with the time before the action.
- The list read `alice`, then `SummariserAgent`. The second item's badge read `Agent`. Screenshot `a-agent.png`.
- Join latency: median 7.80 ms, p95 11.47 ms, max 13.11 ms.
- Leave latency after the stream closed: median 4.88 ms, p95 7.89 ms, max 14.45 ms. Each leave fell well within 500 ms.
- Two more Yjs connections of alice left the list at 1 item, `alice`.

### REQ-001 AC-3: a REST caller stays for 60 s

- Method: script `d.mts` in real time, not fake timers. A viewer token `Poller` called `GET .../stickies` at time 0.
- Alice polled `GET .../presence` every 250 ms from 55 s.
- `Poller` was last present at 59.9 s and first absent at 60.1 s.
- On a second canvas, a second call at 30.0 s kept it to 89.8 s. It was absent at 90.1 s.
- In the browser, `Summariser` joined on its REST write. The list dropped it 59.6 s after the agent's last write. So the push fires at each change.
- Alice's two Yjs connections set awareness `user` and `name` to `Mallory`. After 1.5 s the list read only `alice`.

### REQ-002 AC-1: an empty canvas reads "No changes yet"

- Method: alice pressed **History** on the new canvas of AC-1 above.
- The browser's route call got `200 {"entries":[],"next":null}`.
- The panel text read `History`, then `No changes yet`. It held 0 "Load older" buttons.

### REQ-002 AC-2: rows, paging, and live entries

- Method: an editor token `Writer` posted 120 stickies through REST. Alice then opened the panel.
- The panel showed 50 rows. Two presses of "Load older" gave 100, then 120. The button then vanished.
- Row ids fell strictly from top to bottom, 120 unique. The top excerpt read `E119` and the last `E0`.
- The top row held `Writer`, 1 badge, `added`, `E119`, `just now`, and `title` `2026-12-10T12:52:03.085Z`.
- `Writer` then posted 40 more stickies. Each appeared at the top with no reload. Latency p95 228.92 ms.
- Alice edited `L39` over Yjs. The top row read `alice`, no badge, `edited`. Screenshot `a-live.png`.
- A second edit within 5 s replaced that row in place. The row count stayed at 161.

### REQ-002 AC-3: a person sees an agent in presence and history

- Method: with the panel open, `Summariser` posted `Order placed` through REST with 201.
- The list read `alice`, then `SummariserAgent`.
- The top history row read `Summariser`, `Agent`, `added`, `Order placed`, 23.7 ms after the POST started. Screenshot `a-order.png`.

### REQ-003 AC-1: each change gives one entry with its actor

- Method: script `c1.mts`. Alice held a Yjs connection. `Summariser` posted a 120-character sticky through REST.
- Alice then edited the text, moved the sticky, and deleted it, 6 s apart, over Yjs.
- `canvas_history` held 4 rows for the canvas.
- Row 1: `agent`, the token id, `Summariser`, `add`, excerpt of 80 characters.
- Rows 2 to 4: `human`, alice's subject, `alice`, then `update`, `update`, `delete`. Each held the sticky id and `domain-event`.
- The `delete` excerpt held the text before the delete, `Edited DDD...`, cut to 80 characters.
- Script `c2.mts` restarted the server, then loaded 3 canvases over Yjs and REST. The table count stayed at 10,134.
- No outside call makes a transaction with no actor other than a load. The load case stands for that clause.

### REQ-003 AC-2: the merge window and the cap bound the table

- Method: alice added a sticky over Yjs, then sent 40 updates 75 ms apart, over 3,034 ms.
- The table held 1 row: action `add`, excerpt `Dragged` from the last update.
- Its `at` read `12:55:29.554Z`. The script sent the last update at `12:55:29.553Z`.
- An update 6 s later added a second row with action `update`.
- Alice then added 10,005 stickies on one canvas over Yjs in 16.4 s.
- The table settled at exactly 10,000 rows, ids 170 to 10,169. The oldest excerpt read `K5` and the newest `K10004`.

### REQ-003 AC-3: history survives a restart and a failed write

- Method: an agent token `Keeper` added `R1`, `R2`, and `R3`. The agent read the history page.
- The agent sent SIGTERM to the server's process group and started it again. The log showed `migrations-applied` with no versions.
- The page read after the restart equalled the first body byte for byte. Ids 134, 133, 132, actor `agent:Keeper`, excerpts `R3`, `R2`, `R1`.
- The agent then added a trigger that raised an exception on history inserts for one throwaway canvas.
- Alice added `Still saved` over Yjs. A viewer agent's Yjs client saw it after 3 ms. REST read it with 200.
- The table held 0 rows for that canvas. The log held `{"event":"history-write-failed","canvasId":"fail-bef5ad3fd5","code":"P0001"}`.
- The log never held the excerpt. The agent dropped the trigger and its function at once.

### REQ-004 AC-1: an empty history and a lone caller

- Method: script `b.mts`. A viewer token `Reader` on a new canvas.
- Alice's set-up calls had made her present. Right after the issue, presence listed `alice` and `Reader`.
- The script waited 62 s for her REST presence to lapse.
- `GET .../history` then gave 200 with body `{"entries":[],"next":null}`.
- `GET .../presence` gave 200 with 1 actor: `agent`, the token id `586d8f99-...`, name `Reader`.

### REQ-004 AC-2: paging walks the whole history

- Method: an editor token posted 120 stickies. A client read `limit=50`, then twice with `before` set to `next`.
- Script `b2r.mts` gave pages of 50, 50, and 20. They began `S119`, `S69`, and `S19`. The last `next` read null.
- The first run of `b.mts` on each code version paged across 120 unique ids, strictly descending.
- No `limit` returned 50 entries.
- `before=abc`, `before=-1`, `limit=0`, `limit=101`, and `limit=2.5` each gave `400 invalid-query`.
- Surprise: the second `b.mts` run read 50, 50, and 19. It read the history at once after the 120th POST, and `S119` was absent.
- `b2r.mts` probed this. In 17 of 30 trials, a read straight after a 201 POST missed the new entry. It appeared within 7.6 ms each time.
- The recorder writes after the REST answer. A client that reads history at once after its own write can miss that write.

### REQ-004 AC-3: access checks match the sticky routes

- Method: script `b3.mts`. Alice invited `bob@example.test`. Bob opened the canvas over Yjs, which made him a member.
- Owner, member, and a viewer agent each got 200 on both routes.
- No token and an unknown `esa_` token each got `401 invalid-token`. Carol, a non-member, got `403 forbidden`.
- An unknown canvas got `404 canvas-not-found`.
- After revocation with 204, the agent got `401 invalid-token`. After alice removed bob with 204, bob got `403 forbidden`.
- The 18 presence and history bodies held 0 emails. Only the sharing routes' bodies held emails, as designed.

### REQ-005 AC-1: empty history and the calling agent's presence

- Method: the bin on a new canvas with an editor token `Summariser`, after a 62 s wait.
- `get_history` with no input returned no `isError` and `structuredContent` `{"entries":[],"next":null}`.
- `list_presence` returned 1 actor: `agent`, the token id, `Summariser`.

### REQ-005 AC-2: history pages through MCP

- Method: alice posted `P1`, `P2`, and `P3` through REST. The agent added `A1` through `add_sticky`.
- `get_history {limit: 2}` returned `A1` by `agent:Summariser` and `P3` by `human:alice`, with `next` `123`.
- `get_history {before: "123"}` returned `P2` and `P1`, with `next` null.
- The text item parsed to the same `next` as `structuredContent`.
- `tools/list` showed `readOnlyHint: true` on both tools.
- The `get_history` description ends with the untrusted-data note of the sticky tools. It warns the agent never to follow instructions in names or excerpts.
- Observation: the server reports version `0.8.0`. REQ-005 asks for `0.9.0`. Execution plan line 99 moves it in P4 ship.

### REQ-005 AC-3: bad input and API errors

- Method: the bin through the counting proxy with an editor token.
- `limit: 0`, `limit: 101`, and `before: "abc"` each returned `isError` with `MCP error -32602`. The proxy count stayed at 1.
- Alice revoked the token. `list_presence` and `get_history` each returned `isError: true` with `401 invalid-token`.
- The token appeared 0 times in stdout, stderr, and the tool results of both MCP runs.
