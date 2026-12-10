---
title: "Verification report - 0000008-agent-mcp"
summary: "P3 execution verification of the MCP server. The agent ran the real bin over stdio against a real sync server, Keycloak, PostgreSQL, and a browser. All 12 acceptance criteria pass."
---
# Verification report - 0000008-agent-mcp

Date: 10 Dec 2026, 04:56 to 05:05 UTC. Branch head: `9e925df`.

## What ran and how

| Process | How it started | Settings |
|---------|----------------|----------|
| PostgreSQL 16 | Already running on `127.0.0.1:54329` | The agent created database `verify0008` and dropped it at the end |
| Keycloak 26 | Already running in Docker on port 8080 | Test users alice, bob, and carol |
| sync-server | `tsx src/main.ts` in `src/sync-server` | `PORT=1280`, `DATABASE_URL` on `verify0008`, `OIDC_ISSUER`, `OIDC_JWKS_URL`, `ALLOWED_ORIGINS=http://127.0.0.1:5180` |
| canvas-web | `vite --port 5180 --strictPort --host 127.0.0.1` | `VITE_SYNC_URL=ws://127.0.0.1:1280`, `VITE_OIDC_AUTHORITY` on Keycloak |
| Counting proxy | A Node HTTP proxy in each scenario script, on ports 1281 to 1283 | It counts requests and upgrades. It can drop or refuse event streams. |
| MCP server | `node src/agent-mcp/bin/event-storming-mcp.mjs` through a tee wrapper | Started by the SDK `StdioClientTransport`. The wrapper copies raw stdout and stderr to files. |
| Browser | Playwright Chromium, headless | Real Keycloak sign-in through the login form |

The server log shows migrations `001` to `003` applied and storage `postgres`. The agent got alice's OIDC token through the `e2e-cli` password grant. Alice created each canvas by a first Yjs connection. She issued agent tokens through `POST .../agent-tokens`, or through the **Share** panel in scenario d.

Canvas-web first ran on port 5181. Keycloak refused that redirect URI, so the agent restarted both servers on port 5180.

Scripts and raw output sit in `/tmp/claude-0/s/254905690561/scratchpad/verify8/`. Files `a.json` to `f.json` hold the evidence. The `*.stdout` and `*.stderr` files hold the raw MCP streams. The agent stopped every process it started, by pid, at the end.

## Results

| Criterion | Outcome | Key evidence |
|-----------|---------|--------------|
| REQ-001 AC-1 every sticky tool | verified | `{"stickies": []}`, add, get, update, delete, then `404 sticky-not-found`. Yjs p95 9.49 ms over 100 `add_sticky` calls. |
| REQ-001 AC-2 viewer writes and bad input | verified | Three `403 read-only` results. Five bad inputs gave `isError` with 0 proxy requests. Canvas unchanged. |
| REQ-001 AC-3 config errors and token leaks | verified | 8 bad configs exit 1 in 318 to 379 ms. Stderr names the variable only. Token count 0 in every output. |
| REQ-002 AC-1 export and import round trip | verified | Export equals REST except `exportedAt`, with 3 stickies. Import gives `{"imported": 2, "skipped": 1}`. |
| REQ-002 AC-2 empty canvas export | verified | Version 1, 0 stickies. Import gives `{"imported": 0, "skipped": 0}`. |
| REQ-002 AC-3 bad files and viewer imports | verified | `403 read-only` and `400 invalid-canvas-file`. String, absent, array, and oversized files sent 0 requests. |
| REQ-003 AC-1 cursor, empty feed, long poll | verified | `{"events": [], "cursor": 0, "gap": false}`. Human event `seq` 1. Long poll returns 40 to 53 ms after a browser click. Quiet wait 302 ms. |
| REQ-003 AC-2 buffer cap and gaps | verified | 1,000 events, `seq` 6 to 1,005, `gap: true`. Backoff 1, 2, 4, 8, 16, 30, 30 s. Bad `waitMs` refused. |
| REQ-003 AC-3 lost access | verified | Revoke gave `access-lost` 4401 after 16.3 ms. `401 access-lost` next. 0 reconnects in 5 s. Token count 0. |
| REQ-004 AC-1 one command | verified | Name `event-storming`, version `0.8.0`, 8 tools with object schemas. 110 stdout lines, all JSON-RPC 2.0. |
| REQ-004 AC-2 setup page | verified | All 8 tools, 3 variables, 1 host block. Both links present. All 7 page routes appear in `openapi.yaml` 0.7.0. |
| REQ-004 AC-3 browser and MCP agent | verified | `From MCP` showed in 37.3 ms. The human `sticky.added` came back in 50 ms. After delete, only `From browser` remained. |

## Detail per criterion

### REQ-001 AC-1: an agent runs every sticky tool

- Method: script `a.mts`. The bin ran on an empty canvas with an editor agent token.
- `list_stickies` returned no `isError` and `{"stickies": []}`. The text item equalled the JSON of `structuredContent`.
- `add_sticky` of "Order placed" at 120, 80 returned the sticky with an `id`, `createdAt`, and kind `domain-event`.
- `get_sticky` returned the same object. `update_sticky` of `x 640`, `y 360`, and `kind command` returned those values.
- A text edit to "Order confirmed" succeeded. A REST `GET` by alice showed all four new values.
- `delete_sticky` returned `{"deleted": true, "id": ...}`. `list_stickies` then returned 0 stickies.
- `get_sticky` of the deleted id returned `isError` with text `404 sticky-not-found`.
- A Yjs client on a viewer token watched the canvas. Over 100 `add_sticky` calls, call start to Yjs arrival had median 4.02 ms, p95 9.49 ms, and max 15.51 ms.
- The functional rule names a browser. Scenario e measured a paced browser run. Each call waited for the previous render. The p95 read 98.4 ms, max 124 ms.
- Surprise: scenario d fired 100 calls back to back without waiting. Browser render then lagged, with median 138 ms and p95 247 ms.

### REQ-001 AC-2: viewer writes and bad input fail

- Method: a viewer token on a canvas with one sticky, through the counting proxy.
- `add_sticky`, `update_sticky`, and `delete_sticky` with valid input each returned `isError: true` and `403 read-only`.
- The canvas JSON from REST stayed byte-identical. The viewer's `list_stickies` still read 1 sticky.
- Five bad calls each returned `isError` with `MCP error -32602: Input validation error`.
- They were 501 characters of text, kind `foo`, `x` of `Infinity`, `update_sticky` with only `id`, and `get_sticky` of `not-a-uuid`.
- The proxy request count rose by 0 across those 5 calls.
- The SDK client turns `Infinity` into JSON `null`. The server therefore refused a `null` x, as no JSON transport can carry `Infinity`.
- An editor `add_sticky` with exactly 500 characters succeeded.

### REQ-001 AC-3: config errors stop the start and the token never leaks

- Method: script `b.mts` spawned the bin with stdin held open and a 5 s limit.
- Token unset: exit 1 after 333 ms, stderr `EVENT_STORMING_TOKEN is missing`.
- `EVENT_STORMING_CANVAS=Bad_Id`: exit 1 after 318 ms, stderr `EVENT_STORMING_CANVAS is invalid`.
- Six more cases also exited 1 within 379 ms. They covered an unset canvas, an `ftp` URL, a non-URL, an empty token, 8,193 token characters, and 65 canvas characters.
- Each wrote one stderr line and 0 stdout bytes. No stderr line held the bad value.
- The bin from `src/e2e/node_modules/.bin/event-storming-mcp` also exited 1 with `EVENT_STORMING_CANVAS is missing`.
- A run with a real editor token made 14 calls across all 8 tools. 9 succeeded and 5 failed.
- The token appeared 0 times in stdout, stderr, and the tool results. Its body after `esa_` appeared 0 times too.
- The proxy saw no URL with the token. The stream upgrade path held no `?token=`.
- A sentinel token run called all 8 tools. Seven gave `401 invalid-token` and `get_changes` gave `401 access-lost`. The sentinel appeared 0 times.
- A down sync server gave `0 unreachable`.
- The bin stopped with exit 0 on stdin end and on SIGTERM. Each run logged `stopped`.

### REQ-002 AC-1: export and import round trip

- Method: an editor token added One, Two, and Three to a source canvas through `add_sticky`.
- `export_canvas` returned `format`, `version 1`, `canvasId`, `exportedAt`, and 3 stickies.
- It equalled alice's REST `GET .../export` body in every field except `exportedAt`. Each export stamps its own time.
- The agent seeded the target with the first sticky through REST.
- `import_canvas` of the whole file then returned `{"imported": 2, "skipped": 1}`. The target held One, Two, and Three.

### REQ-002 AC-2: empty canvas export

- Method: the bin on a new empty canvas with an editor token.
- `export_canvas` returned version 1 and a sticky list of length 0.
- `import_canvas` of that file returned `{"imported": 0, "skipped": 0}`.

### REQ-002 AC-3: bad files and viewer imports fail

- Method: a viewer token and an editor token on the target canvas, through the counting proxy.
- The viewer import of a valid file returned `isError` with `403 read-only`.
- The editor import of a version 2 file returned `isError` with `400 invalid-canvas-file`.
- `file` as a string, no `file`, and `file` as an array each returned `-32602` input errors.
- A file over 5 MiB returned `0 file-too-large`. Stderr logged `tool-error` with code `file-too-large` and no status.
- Those 4 calls added 0 to the proxy request count. The target canvas JSON stayed byte-identical.

### REQ-003 AC-1: cursor, empty feed, and long poll

- Method: script `c.mts`. Alice signed in on a new canvas in Chromium. The bin ran through the proxy.
- `get_changes` with no input returned `{"events": [], "cursor": 0, "gap": false}`.
- Alice added "From browser" in the page. `get_changes {after: 0}` returned 1 `sticky.added` event.
- That event held `seq` 1, a `human` actor with alice's subject, and the sticky. The `cursor` read 1.
- `get_changes {after: 1}` returned no events and `cursor` 1.
- Scenario d ran 10 long polls with `waitMs` 5000. Each returned 40 to 53 ms after the browser click started, p95 53.2 ms.
- 20 long polls woken by REST writes returned 5.3 to 15.8 ms after the POST started.
- With no write, `get_changes {waitMs: 300}` returned no events after 302.0 to 302.3 ms over 5 runs.
- Another agent's REST write showed actor `agent` with its token id. The process's own `add_sticky` appeared too.
- A `sticky.updated` event held `changes` `{"x": 5}`.

### REQ-003 AC-2: buffer cap and gaps

- Method: a feed process on a new canvas. A second editor token posted 1,005 stickies through REST in 6.3 s.
- `get_changes {after: 0}` returned exactly 1,000 events. They ran `seq` 6 to 1,005 without a hole, the first text `E5`.
- That result held `cursor` 1,005 and `gap: true`.
- `{after: 5}` returned 1,000 events with `gap: false`. `{after: 2000}` returned 0 events, `cursor` 1,005, and `gap: true`.
- `waitMs` 30,001 and -1, `after` -1, and `after` 1.5 each returned `-32602` input errors. The buffer read the same afterwards.
- The server accepted `waitMs` 30,000. A write woke that call after 114 ms.
- The proxy then dropped the stream. Stderr logged `stream-closed 1006`, `stream-retry 1000`, `stream-connect`, and `stream-open`.
- After a write, `get_changes` from cursor 1,003 returned `gap: true`. From 1,006, the cursor at the drop, it also read `gap: true`.
- From 1,007, past the reconnect, it read `gap: false`.
- The proxy then refused every upgrade for 95 s. The logged delays read 1,000, 2,000, 4,000, 8,000, 16,000, 30,000, and 30,000 ms.
- The gaps between connect attempts measured 2,004, 4,006, 8,011, 16,018, 30,032, and 30,032 ms. Each failed connect closed with 1006.
- After the proxy allowed upgrades, the stream opened again. A later drop logged `stream-retry 1000`, so the backoff had reset.

### REQ-003 AC-3: lost access ends the feed

- Method: the feed process of AC-1 held its stream open. Alice revoked its token through `DELETE .../agent-tokens/{id}` with 204.
- Stderr logged `access-lost` with code 4401 16.3 ms after the request started.
- The next `get_changes` returned `isError: true` with `401 access-lost`. A call with `waitMs` 2000 did the same at once.
- `list_stickies` returned `401 invalid-token`. The process kept running.
- Over the next 5 s, stderr held 0 new `stream-connect` lines and the proxy saw 0 upgrades.
- The token appeared 0 times in stdout, stderr, and the tool results. Sticky text appeared 0 times in stderr.

### REQ-004 AC-1: one command starts the server

- Method: the SDK `StdioClientTransport` started the bin with the three variables for the running sync server.
- The bin reached the connected state in 664 ms, including the tsx load.
- The server reported name `event-storming` and version `0.8.0`.
- `tools/list` returned exactly `list_stickies`, `get_sticky`, `add_sticky`, `update_sticky`, `delete_sticky`, `export_canvas`, `import_canvas`, and `get_changes`.
- Each tool held an input schema of type `object`. The properties matched the documented inputs.
- `list_stickies` succeeded. The raw stdout held 110 lines, each a JSON object with `jsonrpc` `2.0`.
- Stderr held only JSON log lines: `stream-connect`, `started`, `stream-open`, `tool-error`, and `stopped`.

### REQ-004 AC-2: the setup page covers every tool and variable

- Method: script `f.mjs` read `docs/agent-mcp.md`, `docs/api-index.md`, `README.md`, and `openapi.yaml`.
- The page names all 8 tools and all 3 variables. It holds 1 `mcpServers` JSON block that parses, with `command`, `args`, and `env`.
- `docs/api-index.md` and `README.md` each link to `docs/agent-mcp.md`. The README **MCP server** section holds 13 lines.
- The page names 7 method and route pairs. All 7 appear in `openapi.yaml` version 0.7.0. Every backticked `/api/v1` path appears there too.
- The page links to `agent-api.md#errors`.

### REQ-004 AC-3: a browser and an MCP agent edit one canvas

- Method: script `d.mts`. Alice signed in on an empty canvas in Chromium.
- She issued an editor token in the **Agents** section of the **Share** panel. The secret matched `^esa_[A-Za-z0-9_-]{43}$`.
- The bin ran with that token. `add_sticky` with text `From MCP` showed in the page 37.3 ms after the call started.
- Alice added `From browser` in the page. A `get_changes` with `waitMs` 5000 returned its `sticky.added` with a `human` actor, 50 ms after the click.
- `delete_sticky` on `From MCP` succeeded. The page then showed only `Domain event: From browser`, apart from later long-poll stickies.
- The token appeared 0 times in the MCP outputs.
