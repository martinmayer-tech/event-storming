---
title: "Verification report - 0000010-pain-points-tech-notes"
summary: "P3 execution verification of phases, the pain points panel, and technology notes. The agent ran the real sync server, canvas-web, the MCP bin, Keycloak, PostgreSQL, and a browser. 15 criteria pass. One clause is not-verifiable."
---
# Verification report - 0000010-pain-points-tech-notes

Date: 10 Dec 2026, 18:49 to 18:58 UTC. Branch head at the end: `cf04fe8`.

## What ran and how

| Process | How it started | Settings |
|---------|----------------|----------|
| PostgreSQL 16 | Already running on `127.0.0.1:54329` | The agent created database `verify0010` and dropped it at the end |
| Keycloak 26 | Already running in Docker on port 8080 | Test users alice, bob, and carol |
| sync-server | `tsx src/main.ts` in `src/sync-server` | `PORT=1234`, `DATABASE_URL` on `verify0010`, `OIDC_ISSUER`, `OIDC_JWKS_URL`, `ALLOWED_ORIGINS=http://127.0.0.1:5173` |
| canvas-web | `vite --port 5173 --strictPort --host 127.0.0.1` | `VITE_SYNC_URL=ws://127.0.0.1:1234`, `VITE_OIDC_AUTHORITY` on Keycloak |
| Browser | `require('playwright')`, `chromium.launch()` with no options | Viewport 1280 by 720, `deviceScaleFactor` 1. Real Keycloak sign-in through the login form. |
| curl | `curl` from script `http.mts` | Agent tokens that alice issued through `POST .../agent-tokens` |
| Counting proxy | A Node HTTP proxy in `lib.mts` on port 1291 | It counts requests that reach the sync server |
| MCP server | `node src/agent-mcp/bin/event-storming-mcp.mjs` through a tee wrapper | Started by the SDK `StdioClientTransport`. The wrapper copies stdout and stderr to files. |
| Yjs clients | `HocuspocusProvider` in Node with board-model | An OIDC token of alice, bob, or carol |

The agent first started the server with `SYNC_STORAGE=memory`. In that mode a canvas vanished once its last client left. A Node write followed by a fresh read gave `[]`. So the agent moved to PostgreSQL storage for every run below.

Commits `46990c8` to `cf04fe8` landed during the first run. They touch `events.ts` and the MCP `changes.ts`. The agent restarted the server at 18:56 on the new code and ran every script again. The second run matched the first in every field except ids and timings. Every result below comes from code at `cf04fe8`.

Scripts and raw output sit in `/tmp/claude-0/s/254905690561/scratchpad/verify10/`. Files `ui1.json`, `ui2.json`, `http.json`, `acc.json`, `mcp.json`, and `persist.out` hold the evidence. Screenshots `r1-*.png`, `r2-*.png`, `r3-*.png`, and `r4-*.png` show the pages and the scene. Folder `run1/` holds the first run. The agent stopped every process it started, by process group, at the end.

## Results

| Criterion | Outcome | Key evidence |
|-----------|---------|--------------|
| REQ-001 AC-1 no phase reads Big Picture | verified | Both canvases read "Big Picture". Palette and legend: Domain event, Actor, External system, Hotspot. The 0.9.0 canvas kept 3 stickies, roots `stickies` only, same state vector. |
| REQ-001 AC-2 phase change reaches every browser | verified | Bob set "Process Modelling". Alice and carol read it. 7 kinds. Edit form kept "Aggregate". Carol's selector disabled. p95 29.5 ms and 32.2 ms over 50 changes. |
| REQ-001 AC-3 server checks the canvas root | verified | `storming`, `colour`, and root `notes` each closed with `invalid-update`. The phase stayed `process-modelling`. `software-design` passed and 3 browsers listed 8 kinds. |
| REQ-002 AC-1 empty panel | verified | Panel read "No hotspots yet". The "Pain points" list held 0 items. |
| REQ-002 AC-2 reading order, live | verified | Order "Untitled hotspot", "Slow refunds", "Lost orders". Bob's hotspot at (0, 0) headed the list. As a domain event it left. No navigation. |
| REQ-002 AC-3 going to a hotspot | verified | Browser B chose "Slow refunds" at (2000, 1500). The canvas centre turned hotspot pink `#ff3d9a`. A drag from the centre moved it by (50, 30). |
| REQ-002 AC-3 passes in CI | not-verifiable | No CI run exists for this feature yet. The last run is on `fd289be`. P4 opens the PR. The spec passed locally in 3.2 s. |
| REQ-003 AC-1 add and clear a note | verified | A white "T" marker showed in 3 browsers. List read "Technology note: Runs on Kafka". After clearing, the map had no `note` key and the marker went. |
| REQ-003 AC-2 server checks the note | verified | 501 characters and a number each closed with `invalid-update`. The note stayed "Before note". 500 characters passed. `<b>x</b>` rendered as literal text. |
| REQ-003 AC-3 notes and phase survive a file | verified | Export read version 2, `process-modelling`, and the note. Import kept both stickies, the note, and the phase. Version 1 gave "Big Picture". Version 3 gave "unsupported format or version". |
| REQ-004 AC-1 agent reads and sets the phase | verified | GET `200 {"phase":"big-picture"}`. PUT `200 {"phase":"process-modelling"}`. The browser read "Process Modelling" after 5 ms. Viewer PUT `403 read-only`. |
| REQ-004 AC-2 kind filter | verified | `kind=hotspot` gave `200 []`, then the 2 hotspots only. `kind=storm`, `kind=`, and a repeated `kind` each gave `400 invalid-query`. |
| REQ-004 AC-3 notes and bad bodies | verified | POST answer held the note. PATCH `note: ""` and a later GET held no `note`. 501 characters gave `400 invalid-sticky`. 4 bad PUT bodies gave `400 invalid-body`. |
| REQ-005 AC-1 MCP phase tools | verified | `get_phase` gave `big-picture`, `set_phase` gave `software-design`. Viewer `set_phase` gave `403 read-only`. Hints `readOnlyHint: true` and `idempotentHint: true`. |
| REQ-005 AC-2 MCP hotspots and notes | verified | `list_stickies {kind: "hotspot"}` gave `{"stickies":[]}`. After `add_sticky` it held the hotspot with its note. `update_sticky {note: ""}` gave no `note`. |
| REQ-005 AC-3 MCP bad input stays local | verified | 4 bad inputs gave `-32602` errors. The proxy count stayed at 8. Revoked token gave `401 invalid-token`. Token count 0 in every output. |

## Non-functional requirements

| NFR | Outcome | Measured |
|-----|---------|----------|
| Phase change to another browser, p95 below 200 ms | verified | Alice p95 29.5 ms, median 19.9 ms, max 33.6 ms over 50 changes. Carol p95 32.2 ms, max 36.3 ms. |
| A 0.9.0 canvas opens in 0.10.0 | verified | Same 3 stickies and state vector before and after the browser opened it. No `canvas` root. |
| Canvas file versions 1 and 2 import, others fail | verified | Browser and REST both took versions 1 and 2. Version 3 failed in both. |
| Phase and notes persist | verified | Phase `software-design` and note "Runs on Kafka" read back after a server restart on PostgreSQL |
| Logs never show a note or a token | verified | 608 log lines held 0 note texts and 0 `esa_` strings. Each refusal named the canvas and the rule. |

## Detail per criterion

### REQ-001 AC-1: a canvas with no phase reads Big Picture

- Method: script `ui1.mts`. Alice signed in and opened a new canvas.
- The "Phase" selector read "Big Picture". Its options read "Big Picture", "Process Modelling", "Software Design".
- The palette "Sticky kind" and the "Legend" list each read Domain event, Actor, External system, Hotspot. Screenshot `r1-new.png`.
- For the 0.9.0 canvas, a Node Yjs client added 3 stickies with board-model and wrote no `canvas` root.
- A fresh client read roots `stickies` only, 3 stickies, and state vector `01c8b6f4ef0615`.
- Alice opened that canvas. The selector, palette, and legend read as above. The list held 3 items. Screenshot `r1-old.png`.
- 1.5 s later a fresh client read the same 3 stickies, the same state vector, and the same update length. Roots stayed `stickies` only.

### REQ-001 AC-2: a phase change reaches every browser

- Method: alice owns the canvas. She invited bob as editor and carol as viewer through `PUT .../invites/{email}`, both 200.
- The canvas held an `aggregate` "Order" and a domain event "Order placed". Alice, bob, and carol each opened it.
- Carol's selector had `disabled` true. Her page showed no palette form.
- Bob chose "Process Modelling" in his selector. Alice and carol then read "Process Modelling".
- Alice's and bob's palettes read Domain event, Command, Actor, Policy, Read model, External system, Hotspot. Carol's legend read the same 7.
- Each list still held "Aggregate: Order". The scene pixel at (600, 240) read `#fff5b1`, the aggregate fill, in alice's and carol's scenes.
- Alice pressed **Edit Aggregate: Order**. The Kind field read "Aggregate". Its 8 options included "Aggregate". Screenshot `r1-ac2-editform.png`.
- Latency: bob changed the phase 50 more times. A `MutationObserver` on each legend stamped the change.
- Alice: median 19.9 ms, p95 29.5 ms. Carol: median 19.6 ms, p95 32.2 ms. Each stamp starts before Playwright's `selectOption`, so it overstates the delay.

### REQ-001 AC-3: the server checks the canvas root

- Method: bob's Node Yjs client wrote each bad change on a fresh connection.
- `phase` "storming", key `colour`, and a new root `notes` each closed the connection with reason `invalid-update`.
- The server log named each rule, such as `phase is not one of PHASES` and `root notes is not allowed`.
- After each write, `GET .../phase` and a fresh client's `phaseOf` read `process-modelling`. The `canvas` root held only `phase`.
- Bob's client then called `setPhase(doc, "software-design")`. REST read `software-design`.
- All 3 browsers read "Software Design" within 35 ms. Alice's and bob's palettes held 8 kinds. Carol's legend held 8. Screenshots `r1-ac3-*.png`.

### REQ-002 AC-1: an empty canvas has no pain points

- Method: script `ui2.mts`. Alice posted 2 domain events through REST and opened the canvas.
- The "Pain points" button read `aria-expanded` false. Alice pressed it and it read true.
- The "Pain points panel" region read "No hotspots yet". The "Pain points" list held 0 items. Screenshot `r2-empty.png`.

### REQ-002 AC-2: the panel lists hotspots in reading order, live

- Method: a Node Yjs client added "Slow refunds" at (400, 100), "Lost orders" at (100, 300), and "" at (100, 100).
- The list read "Untitled hotspot", "Slow refunds", "Lost orders". Screenshot `r2-order.png`.
- Bob added "Card declined" as a hotspot in his browser. He then set X 0 and Y 0 in the edit form.
- Alice's list read "Card declined" first, then the other 3. Screenshot `r2-added.png`.
- Bob changed its kind to "Domain event". Alice's list returned to the 3 earlier items.
- Alice's page kept a marker set in its window, and its navigation count stayed at 4. So no reload took place.

### REQ-002 AC-3: going to a hotspot, end to end

- Method: two browsers, alice as A and bob as B, on one canvas.
- A set "Process Modelling". B read it, and its palette held "Command".
- A added hotspot "Slow refunds", moved it to (2000, 1500), and added "Lost orders".
- A added domain event "Order placed" with the note "Runs on Kafka". B's list read "Technology note: Runs on Kafka".
- B opened "Pain points". The list read "Lost orders", "Slow refunds".
- Before the choice, the centre of B's 1246 by 504 canvas read `#f7f7f2`, the background. Screenshot `r2-go-before.png`.
- B pressed "Slow refunds". The centre and 4 points 40 px away read `#ff3d9a`, the hotspot fill. Points 100 px away read background. Screenshot `r2-go-after.png`.
- B dragged from the centre by (50, 30). REST then read the hotspot at (2050, 1530).
- `phases-notes.spec.ts` passed against the same servers in 3.2 s.
- The CI clause is `not-verifiable`. The branch's last CI run is on `fd289be`, before this feature. P4 opens the PR that runs it.

### REQ-003 AC-1: a person adds and clears a note

- Method: alice, bob, and carol had the canvas of REQ-001 AC-2 open.
- Before the note, the scene pixels at (238, 110) and (250, 122) read `#ff9f1c`, the domain event fill, in each browser.
- Alice opened **Edit Domain event: Order placed**, typed "Runs on Kafka" in "Technology note", and saved.
- Both pixels then read `#ffffff`, the marker tag, in all 3 browsers. Screenshots `r3-note-*.png` show a "T" in the top-right corner.
- Each list item read "Domain event: Order placed", then "Technology note: Runs on Kafka".
- Alice emptied the field and saved. A fresh Yjs client read keys `createdAt`, `id`, `kind`, `text`, `x`, `y` and no `note`.
- The pixels read `#ff9f1c` again in all 3 browsers. No list item held a note line.

### REQ-003 AC-2: the server checks the note

- Method: alice set the note "Before note" through REST PATCH with 200. Bob's Node Yjs client then wrote each value.
- A note of 501 characters closed with `invalid-update`. REST still read "Before note".
- A note of type number closed with `invalid-update`. REST still read "Before note".
- A note of 500 characters passed. REST read a note of length 500.
- A note `<b>x</b>` passed. Each browser's note line read the literal text `Technology note: <b>x</b>`.
- Its HTML held `&lt;b&gt;x&lt;/b&gt;` and 0 `b` elements. Screenshot `r3-html.png`.
- Carol's viewer Yjs client wrote a note. REST still read `<b>x</b>`. Carol's page showed 0 Edit buttons.

### REQ-003 AC-3: notes and the phase survive a canvas file

- Method: alice set "Process Modelling" and added "Order placed" and the command "Place order" in the browser.
- She gave "Order placed" the note "Runs on Kafka", then pressed **Export JSON**.
- The download read format `eventstorming-canvas`, version 2, phase `process-modelling`, and the note on one sticky.
- She imported it through "Canvas JSON file" into a new canvas. The status read "Imported 2 stickies. Skipped 0."
- The selector read "Process Modelling". The list held both stickies and the note line.
- A version 1 file of the same stickies, without notes, imported 2 stickies. The selector read "Big Picture". No item held a note.
- The same file at version 3 showed the alert "Import failed: unsupported format or version". The list stayed empty.

### REQ-004 AC-1: an agent reads and sets the phase

- Method: script `http.mts` with `curl`. Alice issued an editor token and a viewer token on a new canvas. Her browser had it open.
- `GET .../phase` with the editor token gave `200 {"phase":"big-picture"}`.
- `PUT .../phase` with `{"phase": "process-modelling"}` gave `200 {"phase":"process-modelling"}`.
- Alice's selector read "Process Modelling" 5 ms later. Screenshot `r4-browser.png`.
- The viewer's PUT gave `403 {"error":"read-only"}`. The viewer's GET then read `process-modelling`, as did alice's OIDC GET.
- Script `acc.mts` compared `GET /stickies` and `GET /phase` for 5 callers on a known and an unknown canvas.
- Each pair matched: no token or an unknown token `401 invalid-token`, non-member `403 forbidden`, unknown canvas `404 canvas-not-found`.
- An agent token on another canvas gave `401 invalid-token` on both. After revocation with 204, both routes gave `401 invalid-token`.

### REQ-004 AC-2: the kind filter lists hotspots

- Method: the editor token posted 2 domain events.
- `GET .../stickies?kind=hotspot` gave `200 []`.
- After 2 hotspot POSTs, the same call gave those 2 only, "Slow refunds" then "Lost orders".
- `kind=storm`, `kind=`, and `kind=hotspot&kind=actor` each gave `400 {"error":"invalid-query"}`.

### REQ-004 AC-3: notes travel through the sticky routes, and bad bodies fail

- POST with `note` "Runs on Kafka" gave 201, and the body held the note.
- PATCH with `note` "" gave 200 with no `note` field. A later GET held no `note` field.
- POST and PATCH with a 501-character note each gave `400 invalid-sticky`. A PATCH with a numeric note did too.
- POST with a 500-character note gave 201.
- PUT bodies `{"phase": "storming"}`, `{}`, `{"phase": "big-picture", "x": 1}`, and `{` each gave `400 {"error":"invalid-body"}`. The phase stayed `process-modelling`.
- `GET .../export` gave version 2 with the phase and the 500-character note.
- `POST .../import` of that file into a new canvas gave `{"imported":6,"skipped":0}`. The phase read `process-modelling`, and the note came across.
- A version 1 file gave `{"imported":6,"skipped":0}` and phase `big-picture`. A version 3 file and a file with phase `storming` each gave `400 invalid-canvas-file`.

### REQ-005 AC-1: an agent reads and sets the phase through MCP

- Method: script `mcp.mts`. The bin ran over stdio with an editor token through the counting proxy. A second bin ran with a viewer token.
- `get_phase` gave `structuredContent` `{"phase":"big-picture"}` and the same JSON as text.
- `set_phase {phase: "software-design"}` gave `{"phase":"software-design"}`.
- The viewer's `set_phase` gave `isError: true` with text `403 read-only`.
- `tools/list` showed `readOnlyHint: true` on `get_phase`. `set_phase` showed `readOnlyHint: false`, `destructiveHint: false`, and `idempotentHint: true`.
- The `set_phase` description states that the canvas refuses no sticky kind because of the phase.
- Observation: the server reports version `0.9.0`. REQ-005 asks for `0.10.0`. Execution plan line 105 moves it in P4 ship.

### REQ-005 AC-2: hotspots and notes through the sticky tools

- Method: alice posted 1 domain event through REST.
- `list_stickies {kind: "hotspot"}` gave `{"stickies":[]}`.
- `add_sticky` with kind `hotspot` and `note` "Runs on Kafka" gave the sticky with its note.
- The same `list_stickies` call then gave that one sticky with its note.
- `update_sticky {id, note: ""}` gave the sticky with no `note` field. A later `list_stickies` showed no `note` either.
- The `list_stickies` description names sticky text and notes as untrusted data.

### REQ-005 AC-3: bad input stays local

- `set_phase {phase: "storming"}`, `list_stickies {kind: "storm"}`, and `add_sticky` with a 501-character note each gave `isError` with `MCP error -32602`.
- `update_sticky` with a 501-character note gave the same error.
- The proxy count read 8 before and 8 after the 4 calls.
- Alice revoked the editor token with 204. `get_phase` and `set_phase` each gave `isError: true` with text `401 invalid-token`.
- The editor token, the viewer token, and alice's token each appeared 0 times in stdout, stderr, and the tool results.
