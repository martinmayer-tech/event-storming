---
title: "Interface Contract: Agent MCP Server"
summary: "The process, environment, MCP tool, prompt, resource, error, change feed, and log interfaces of the agent MCP server."
status: "active"
version: "0.14.0"
---
# Interface Contract - Agent MCP Server

**Component:** agent-mcp
**Package:** `@event-storming/agent-mcp`
**API spec:** none. The tools call routes of `src/sync-server/docs/openapi.yaml`.

## Process

| Interface | Detail |
|-----------|--------|
| Bin | `event-storming-mcp`, at `bin/event-storming-mcp.mjs`. It registers the `tsx` loader and imports `src/main.ts`. |
| Package script | `start` runs `tsx src/main.ts` |
| Stdin and stdout | MCP JSON-RPC through `StdioServerTransport`. Nothing else writes to stdout. |
| Stderr | One JSON log line per event. A configuration failure writes one plain text line. |
| Exit codes | 1 on a configuration failure. 0 after stdin ends, or on `SIGINT` or `SIGTERM`. |
| Package export | `.` exports `src/server.ts`: `createMcpServer`, `SERVER_NAME`, `SERVER_VERSION`, and the `ToolContext` type |

## Environment

| Variable | Default | Rule |
|----------|---------|------|
| `EVENT_STORMING_URL` | `http://localhost:1234` | The web or sync address. An `https` URL, or an `http` URL to `localhost`, `127.0.0.1`, or `[::1]`, with no `?`, `#`, or user info (ADR-0131). `normaliseAddress` adds `https://` to a bare host, or `http://` to a bare loopback host, and drops spaces and trailing slashes (ADR-0196). |
| `EVENT_STORMING_CANVAS` | none | Matches `^[a-z0-9-]{1,64}$`. It names the board that opens at start. With no value, no board opens until `create_board` or `open_board` runs (ADR-0194). |
| `EVENT_STORMING_TOKEN` | none, required | 1 to 8,192 visible ASCII characters, with no space. An empty value counts as missing. |
| `EVENT_STORMING_OIDC_ISSUER` | none | Same rule as `EVENT_STORMING_URL`, with the scheme required. Set all three renewal variables or none (ADR-0034). Discovery and renewal follow no redirect (ADR-0156). |
| `EVENT_STORMING_OIDC_CLIENT_ID` | none | Matches `^[\w.-]{1,128}$`. |
| `EVENT_STORMING_REFRESH_TOKEN` | none | Same rule as `EVENT_STORMING_TOKEN`. |

A failure message reads `{variable} is missing` or `{variable} is invalid`. It never holds the value.

## Start-up discovery

After the variable check, `resolveServiceUrl` finds the sync server before the server modules load (ADR-0196).

1. `GET {address}/health` must answer 200 with `{"status":"ok"}`. The process then uses the address.
2. `GET {origin}/.well-known/event-storming.json` must hold `apiVersion` `v1` and an `apiUrl` that passes the URL rule. Its host must equal the address host or be a subdomain of it, and its `/health` must answer.
3. `GET {scheme}://sync.{host}{:port}/health` must answer. The step skips an IP literal and a host that starts with `sync.`.

Each request carries no Authorization header and no cookie, follows no redirect, and stops after 5 s. If every step fails, stderr reads `EVENT_STORMING_URL names no reachable Event Storming server. Tried: ...` with each URL and its problem, and the process exits with code 1.

## Tools

| Tool | Input | Output | Route |
|------|-------|--------|-------|
| `list_stickies` | `{ kind? }` | `{ stickies }`, of that kind only when `kind` is given | `GET /api/v1/canvases/{canvasId}/stickies`, with `?kind=` when given |
| `get_sticky` | `{ id }` | the sticky | `GET /api/v1/canvases/{canvasId}/stickies/{stickyId}` |
| `add_sticky` | `{ text, kind?, note?, pivotal?, validated?, resolved?, rephrase?, x, y }` | the stored sticky | `POST /api/v1/canvases/{canvasId}/stickies` |
| `update_sticky` | `{ id, text?, kind?, note?, pivotal?, pivotalLabel?, validated?, resolved?, rephrase?, x?, y? }`, at least one field. A `note` of "" clears it. `pivotalLabel` is deprecated. | the sticky after the edit | `PATCH /api/v1/canvases/{canvasId}/stickies/{stickyId}` |
| `delete_sticky` | `{ id }` | `{ deleted: true, id }` | `DELETE /api/v1/canvases/{canvasId}/stickies/{stickyId}` |
| `export_canvas` | none | the version 2 canvas file, with the workshop format in `workshopFormat` and each note | `GET /api/v1/canvases/{canvasId}/export` |
| `import_canvas` | `{ file }`, a version 1 or 2 file of at most 5 MiB as JSON text | `{ imported, skipped }` | `POST /api/v1/canvases/{canvasId}/import` |
| `get_changes` | `{ after?, waitMs? }` | `{ events, cursor, gap }` | none, the change buffer |
| `list_presence` | none | `{ actors }`, each with `kind`, `id`, `name`, and `lastSeenAt` | `GET /api/v1/canvases/{canvasId}/presence` |
| `get_history` | `{ before?, limit? }` | `{ entries, next }`, newest first | `GET /api/v1/canvases/{canvasId}/history` |
| `get_format` | none | `{ format }` | `GET /api/v1/canvases/{canvasId}/format` |
| `set_format` | `{ format }` | `{ format }` after the change | `PUT /api/v1/canvases/{canvasId}/format` |
| `get_phase` | none. Deprecated: use `get_format`. | `{ phase }` | `GET /api/v1/canvases/{canvasId}/phase` |
| `set_phase` | `{ phase }`. Deprecated: use `set_format`. | `{ phase }` after the change | `PUT /api/v1/canvases/{canvasId}/phase` |
| `get_canvas_name` | none | `{ name }` | `GET /api/v1/canvases/{canvasId}/name` |
| `set_canvas_name` | `{ name }` | `{ name }` as stored | `PUT /api/v1/canvases/{canvasId}/name` |
| `send_chat` | `{ text, x, y }` | the stored message | `POST /api/v1/canvases/{canvasId}/chat` |
| `read_chat` | `{ after?, x?, y? }`, with x and y together | `{ messages, cursor }`, oldest first | `GET /api/v1/canvases/{canvasId}/chat` |
| `list_lanes` | none | `{ lanes }`, top to bottom | `GET /api/v1/canvases/{canvasId}/lanes` |
| `add_lane` | `{ name, y, height? }` | the stored lane | `POST /api/v1/canvases/{canvasId}/lanes` |
| `update_lane` | `{ id, name?, y?, height? }` | the lane after the edit | `PATCH /api/v1/canvases/{canvasId}/lanes/{laneId}` |
| `delete_lane` | `{ id }` | `{ deleted: true, id }` | `DELETE /api/v1/canvases/{canvasId}/lanes/{laneId}` |
| `list_frames` | none | `{ frames }`, by creation time | `GET /api/v1/canvases/{canvasId}/frames` |
| `add_frame` | `{ name, x, y, width?, height? }` | the stored frame | `POST /api/v1/canvases/{canvasId}/frames` |
| `update_frame` | `{ id, name?, x?, y?, width?, height? }` | the frame after the edit | `PATCH /api/v1/canvases/{canvasId}/frames/{frameId}` |
| `delete_frame` | `{ id }` | `{ deleted: true, id }` | `DELETE /api/v1/canvases/{canvasId}/frames/{frameId}` |
| `list_connectors` | none | `{ connectors }`, by creation time | `GET /api/v1/canvases/{canvasId}/connectors` |
| `add_connector` | `{ from, to }` | the stored connector | `POST /api/v1/canvases/{canvasId}/connectors` |
| `delete_connector` | `{ id }` | `{ deleted: true, id }` | `DELETE /api/v1/canvases/{canvasId}/connectors/{connectorId}` |
| `list_items` | none | `{ items }`, bottom to top by `z` | `GET /api/v1/canvases/{canvasId}/items` |
| `add_item` | `{ type, x, y, width?, height?, z?, color?, shape?, text?, points?, tool?, thickness?, fontSize? }` | the stored item | `POST /api/v1/canvases/{canvasId}/items` |
| `update_item` | `{ id, ... }` with at least one field | the item after the edit | `PATCH /api/v1/canvases/{canvasId}/items/{itemId}` |
| `delete_item` | `{ id }` | `{ deleted: true, id }` | `DELETE /api/v1/canvases/{canvasId}/items/{itemId}` |
| `get_workshop` | none | `{ step, holdHotspots, timer, narrator, vote, progress }` | `GET /api/v1/canvases/{canvasId}/workshop` |
| `add_stickies` | `{ stickies?, lanes?, frames?, connectors?, layout? }`: up to 200 stickies, 20 lanes, 50 frames, and 400 connectors. A sticky takes the `add_sticky` fields with optional `x` and `y`, and an optional `key`, `lane`, `event` index, and the deprecated `pivotalLabel`. | `{ batch, count, stickies, lanes, frames, connectors }`, each sticky with `id`, `key`, `kind`, `text`, `x`, and `y` | `POST /api/v1/canvases/{canvasId}/sticky-batches` |
| `get_board_summary` | `{ ids? }` | `{ summary }`, plain text | The name, format, stickies, lanes, frames, connectors, and workshop routes |
| `add_pivotal_event` | `{ text, label?, after?, x?, y? }`. `label` is deprecated, and the tool sends nothing for it. | The new pivotal domain event with its `batch` and `moved` counts | `POST /api/v1/canvases/{canvasId}/pivotal-events` (ADR-0202) |
| `set_pivotal_label` | `{ id, label }`. Deprecated. `label` is any string or null. | The sticky, marked pivotal | `PATCH /api/v1/canvases/{canvasId}/stickies/{stickyId}` with `{ pivotal: true }`, or `GET` the sticky when `label` is null |
| `arrange_board` | none | `{ moved, lanes, frames, batch? }` | `POST /api/v1/canvases/{canvasId}/arrange` |
| `get_board_image` | `{ area?, id?, ids?, include?, max_size?, snapshot_id? }`. `area` is `board`, `frame`, `lane`, or `stickies`. `max_size` takes 64 to 4,096 and defaults to 1,568. `snapshot_id` is a UUID. | An image item, a base64 PNG, and a text item `{ area, width, height }`, with `snapshot` for a snapshot | `GET /api/v1/canvases/{canvasId}/image` (ADR-0203), or `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}/image` (ADR-0210) |
| `get_board_report` | `{ format?, max_chars?, snapshot_id? }`. `format` is `markdown` or `csv`. `max_chars` takes 1,000 to 200,000 and defaults to 50,000. | One text item: the untrusted-data line, then the report, cut at a line end with a note past `max_chars` | `GET /api/v1/canvases/{canvasId}/report` (ADR-0208), or `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}/report` (ADR-0210) |
| `save_snapshot` | `{ name? }`, 1 to 80 characters | The snapshot | `POST /api/v1/canvases/{canvasId}/snapshots` (ADR-0210) |
| `list_snapshots` | none | `{ snapshots }`, newest first | `GET /api/v1/canvases/{canvasId}/snapshots` |
| `get_snapshot` | `{ snapshot_id }` | `{ snapshot, board }` | `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}` |
| `compare_snapshots` | `{ from, to }`, two snapshot ids | `{ from, to, changes }` | `GET /api/v1/canvases/{canvasId}/snapshots/compare` |
| `delete_snapshot` | `{ snapshot_id }` | `{ deleted }` | `DELETE /api/v1/canvases/{canvasId}/snapshots/{snapshotId}` |
| `create_board` | `{ name? }` | `{ canvasId, name, role }` | `POST /api/v1/canvases`, then `PUT /api/v1/canvases/{canvasId}/name` when `name` is given |
| `list_boards` | none | `{ boards }`, each with `canvasId`, `name`, `role`, `format`, and the deprecated copy `phase` | `GET /api/v1/canvases` |
| `open_board` | `{ canvasId }` | `{ canvasId, name }` | `GET /api/v1/canvases/{canvasId}/name` |

The server registers 59 tools.

Input schemas in `src/schemas.ts`:

- `id` matches the UUID pattern in upper or lower case. The pattern lists both hex cases and carries no regex flag. The schema that `tools/list` sends then keeps the rule (ADR-0106).
- `text` holds 0 to `MAX_STICKY_TEXT_LENGTH` (500) UTF-16 code units, as board-model counts them. A code point above U+FFFF, as in most emoji, counts as 2 (ADR-0097).
- `note` holds 0 to `MAX_STICKY_NOTE_LENGTH` (500) UTF-16 code units. The SDK refuses a longer note and never cuts it.
- `format`, and the deprecated `phase`, is one of `FORMATS` from `board-model` (ADR-0198).
- The deprecated `pivotalLabel` and `label` take any string. The tools turn a string into `pivotal: true` and never send the text. On `update_sticky` and `set_pivotal_label`, null changes nothing (ADR-0198).
- `name` passes `normaliseCanvasName` from `board-model`: 1 to 80 code points after a trim, with no control character, line break, or bidirectional override. The tool sends the name as given, and the server trims it (ADR-0181).
- `kind` is one of the 13 `STICKY_KINDS` from `board-model`. The `add_sticky` description explains the `glossary` kind (ADR-0193).
- `x` and `y` are finite numbers from -100,000,000 to 100,000,000 (ADR-0080).
- `after` is an integer of 0 or more. `waitMs` is an integer from 0 to 30,000.

Input schemas in `src/tools/activity.ts` (ADR-0023):

- `before` matches `^[0-9]{1,19}$` and is at most `MAX_HISTORY_BEFORE`, 9223372036854775807, as the server requires (ADR-0094). `limit` is an integer from 1 to `MAX_HISTORY_LIMIT` (100). The server defaults it to 50.
- `get_history` sends only the fields the agent gave. Pass `next` as `before` to read the older page.
- Both tools carry `readOnlyHint: true`. Their descriptions mark actor names and excerpts as untrusted data.
- A `list_presence` call counts the agent as present on the canvas for 60 s.

Format tools in `src/tools/phase.ts` (ADR-0024, ADR-0198):

- `get_format` carries `readOnlyHint: true`. A canvas with no stored format reads `big-picture`.
- `set_format` carries `destructiveHint: false` and `idempotentHint: true`. A viewer token gets `403 read-only`.
- `get_phase` and `set_phase` stay registered over `/phase` with the same hints. Their descriptions start with "Deprecated".
- The format guides the palette and legend only. No tool refuses a sticky kind because of it.
- The sticky and canvas file tools mark sticky text and notes as untrusted data.

Chat tools in `src/tools/chat.ts` (ADR-0035):

- `send_chat` takes 1 to 500 code points after a trim, as the server counts them (ADR-0079). The server turns a CRLF or CR into a line feed (ADR-0122). It refuses any control character other than a line feed or tab. The tool runs the same check through `normaliseChatText`, so text the server refuses sends no request (ADR-0123).
- `read_chat` carries `readOnlyHint: true`. `after` takes a whole number from 0 to 999,999,999,999,999, or a string that matches `^[0-9]{1,15}$` (ADR-0090). With x and y, it keeps the messages within 1,000 canvas units.
- A call with only one of x and y gets the SDK text `MCP error -32602: Input validation error` with no request (ADR-0126).
- Both descriptions mark chat text and actor names as untrusted data.
- A `send_chat` past 10 messages in 10 s gets `429 rate-limited`.

Snapshot tools in `src/tools/snapshots.ts` (ADR-0210):

- `list_snapshots`, `get_snapshot`, and `compare_snapshots` carry `readOnlyHint: true`, and their descriptions mark sticky text and snapshot names as untrusted data.
- `save_snapshot` carries `destructiveHint: false`. `delete_snapshot` carries `destructiveHint: true` and `idempotentHint: true`.
- Each snapshot id goes to the server in lower case.

Workshop tool in `src/tools/workshop.ts` (ADR-0191):

- `get_workshop` carries `readOnlyHint: true`. Any token for the canvas may call it.
- While a vote is open, `vote` holds only `state`, `votesEach`, and `voters`. The server adds `results` after the facilitator reveals the vote.
- Each result holds a sticky `id`, `kind`, `text`, and `votes`. The description marks that text as untrusted data.
- `add_sticky` and `update_sticky` take optional booleans `validated` and `resolved` and pass them to the request body. `validated` marks a domain event that the walk-through checked. `resolved` marks a hotspot that the group resolved.
- `add_sticky` and `update_sticky` also take an optional boolean `rephrase` and pass it to the request body. It flags a sticky to reword without making it a hotspot (ADR-0193).

Board tools in `src/tools/boards.ts`, `src/tools/batch.ts`, and `src/tools/summary.ts` (ADR-0194):

- Every tool with `{canvasId}` in its route calls the open board. With no open board, it answers `400 no-board` and sends no request.
- `create_board` needs a team token. A canvas token gets `403 team-token-only`, and a viewer team token gets `403 read-only`. The new board becomes the open board.
- `list_boards` lists the boards the team token created. A canvas token gets `403 human-only`.
- `open_board` reads the board's name first. A board the token cannot reach fails, and the open board stays as it was.
- `get_changes` follows the open board. The change feed starts on the first open board and starts again on each newly opened board.
- `add_stickies` checks the batch rules before any request. `x` and `y` come together, and layout `none` needs both on every sticky. Each `event` names an earlier domain event. Keys are unique, and each frame and connector end names a key of the call or, for a connector, a sticky id. A `pivotalLabel` string needs a domain event. The objects land as one finished batch, and a person can undo it from the History panel (ADR-0197).
- `add_pivotal_event` takes `after` or `x`, not both, and `y` needs `x`. An `after` that names another kind gets `400 after-not-event`, and one that names no sticky gets `404 sticky-not-found`. `arrange_board` carries `destructiveHint: true`.
- The `add_pivotal_event` and `set_pivotal_label` descriptions ask for only the 4 or 5 most significant events, each a real event the group named (ADR-0198).
- The summary lists the pivotal events left to right by their own text. It then lists the phases as unnamed spans: before the first, between each pair, and after the last. With no pivotal event, it says that no pivotal events mark phases yet (ADR-0198).
- A `403 team-token-required` answer, or `403 human-only` from `list_boards` or `create_board`, gets the team token hint after the code.
- `get_board_summary`, `list_boards`, and `open_board` carry `readOnlyHint: true`. The summary shows ids as their first 8 characters unless `ids` is true.
- The summary starts with `SUMMARY_UNTRUSTED`, cuts sticky text to 80 characters, and folds line breaks. It stays under `DEFAULT_SUMMARY_CHARS`, 12,000 characters.
- The descriptions of `add_stickies`, `get_board_summary`, `list_boards`, and `open_board` mark sticky text and board names as untrusted data.
- `get_board_image` carries `readOnlyHint: true`, and its description marks the text in the picture as untrusted data. A frame or lane area without `id` gets `400 id-required`, and a stickies area without `ids` gets `400 ids-required` (ADR-0203).
- `get_board_report` carries `readOnlyHint: true`, and its description marks sticky text in the report as untrusted data. A reply with the wrong content type gets an `invalid-response` tool error (ADR-0208).

A success result holds `structuredContent` with the JSON object and one text item with the same JSON.

## Prompts

`src/facilitation.ts` registers six prompts, one per Big Picture step (ADR-0194). Each returns one user message with the step instructions, the review rule, and the live board summary. The review rule tells the model to add through `add_stickies`, and says a person can undo any batch from the History panel.

| Prompt | Argument | Step |
|--------|----------|------|
| `seed_timeline` | `description`, 1 to 4,000 characters | Propose a first batch of domain events for the domain |
| `enforce_timeline` | none | Sort the events into one line and fill the gaps |
| `pivotal_events` | none | Mark 4 or 5 real pivotal events, each with one sentence of reason, and add lanes |
| `people_and_systems` | none | Add actors and external systems |
| `problems_and_opportunities` | none | Add hotspots and opportunities |
| `wrap_up_checks` | none | Check the board against the wrap-up hints |

With no open board, each prompt says so and names `list_boards`, `open_board`, and `create_board`.

## Resources

| URI | Type | Content |
|-----|------|---------|
| `event-storming://guide/method` | `text/markdown` | `METHOD_GUIDE`, the Big Picture method in our own words. It names every sticky kind and step and quotes no book. |
| `event-storming://board/summary` | `text/plain` | The live summary of the open board, as `get_board_summary` gives it. With no open board, a note names the board tools. |

## Errors

`runTool` in `src/result.ts` turns a failure into `isError: true` with one text item `{status} {code}`.

| Text | Source |
|------|--------|
| `{status} {code}` | The `error` field of an API error answer, such as `403 read-only` |
| `{status} unknown-error` | An error answer with no JSON `error` string |
| `{status} invalid-response` | A success answer that holds no valid JSON |
| `0 unreachable` | `fetch` threw before an answer arrived |
| `0 timeout` | The request and body read together ran past `API_REQUEST_TIMEOUT_MS`, 30 s (ADR-0051) |
| `0 file-too-large` | `import_canvas` with a file over 5 MiB as JSON text. No request goes out. |
| `0 internal-error` | Any other exception in a tool |
| `400 no-board` | A board tool, `get_changes`, or the summary with no open board (ADR-0194). No request goes out. |
| `423 sticky-locked. The person named "..." is editing or moving this sticky in the app ...` | An API 423 answer with `heldBy`. The text quotes the name, capped at 64 characters, marks it as untrusted data, and says to wait a few seconds (ADR-0209). |
| `401 access-lost` | `get_changes` after a 4401 close, a 401 `invalid-token` refusal, or a 403 `forbidden` refusal |

The MCP SDK checks each input against its schema before the tool runs. A bad input gets `isError: true` with the SDK text `MCP error -32602: Input validation error: ...`, and no request goes out.

## Change feed

`src/changeFeed.ts` opens `/api/v1/canvases/{canvasId}/events` through `ws`. It swaps `http` for `ws` in the URL and sends the token in the `Authorization` header.

| Rule | Value |
|------|-------|
| Kept message types | `sticky.added`, `sticky.updated`, `sticky.deleted`. The feed drops the snapshot, `pong`, and unknown types. |
| Sequence | From 1, across reconnects, for the life of the process |
| Buffer | `MAX_BUFFERED_EVENTS` = 1,000. A newer event drops the oldest. |
| Cursor | The `seq` of the last returned event, or the highest `seq` when none returns |
| `gap` | True when the buffer dropped a `seq` above `after`, a reconnect happened at a `seq` at or above `after`, or `after` exceeds the highest `seq` |
| Wait | Up to `waitMs`, capped at `MAX_WAIT_MS` = 30,000. The next event, access loss, or `close` ends the wait. Otherwise the wait lasts at least `waitMs` on the `performance.now()` clock (ADR-0030). |
| Backoff | 1 s, doubling to 30 s. A good open resets it. |
| Access loss | A 4401 close, or a refused upgrade with 401 `invalid-token`. With renewal, the feed renews once and reconnects. Without renewal, or after a refused grant, it stops reconnecting (ADR-0034). After any other failed renewal, the feed waits on the backoff and connects again. The next refusal renews the token (ADR-0074). A refused upgrade with 403 `forbidden` ends access at once (ADR-0133). |

## Logs

Each stderr line holds `time`, `event`, and `canvas`. With no open board, `canvas` reads `none` (ADR-0194).

| Event | Extra fields |
|-------|--------------|
| `started` | none |
| `stopped` | none |
| `stream-connect` | `attempt` |
| `stream-open` | none |
| `stream-closed` | `code` |
| `stream-retry` | `delayMs` |
| `stream-refused` | `status`, `code` |
| `access-lost` | `code` |
| `token-renewed` | none |
| `token-renewal-failed` | `status`, `refused`, and at times `problem`. `refused` is true for a 400 or 401 answer (ADR-0074). `problem` reads `insecure-endpoint` when the token endpoint is neither `https` nor on a loopback host (ADR-0156). |
| `bad-message` | none |
| `tool-error` | `tool`, `code`, and `status`. A `file-too-large` line holds no `status`. |

## Module interface

| Export | File | Use |
|--------|------|-----|
| `parseConfig`, `ConfigError`, `DEFAULT_URL` | `src/config.ts` | Reads the three variables |
| `createApiClient`, `ApiError`, `HttpMethod` | `src/apiClient.ts` | Calls `/api/v1/canvases/{canvas}` routes with the bearer token. `HttpMethod` holds `GET`, `POST`, `PUT`, `PATCH`, and `DELETE`. |
| `createStderrLogger` | `src/log.ts` | Writes JSON log lines to stderr |
| `createChangeFeed`, `eventStreamUrl` | `src/changeFeed.ts` | The change buffer behind `get_changes` |
| `registerActivityTools`, `MAX_HISTORY_LIMIT`, `MAX_HISTORY_BEFORE` | `src/tools/activity.ts` | Registers `list_presence` and `get_history`, the history page cap of 100, and the `before` bound |
| `registerPhaseTools` | `src/tools/phase.ts` | Registers `get_format`, `set_format`, and the deprecated `get_phase` and `set_phase` |
| `registerWorkshopTools` | `src/tools/workshop.ts` | Registers `get_workshop` |
| `stickyNoteSchema`, `formatSchema`, `phaseSchema`, `oldPivotalLabelSchema`, `withoutOldLabel` | `src/schemas.ts` | The note, format, and deprecated input schemas, and the map from an old label to the pivotal mark (ADR-0198) |
| `BoardRef`, `openBoard`, `onBoardChange`, `boardLabel`, `NO_BOARD`, `NO_BOARD_LOG` | `src/apiClient.ts` | The open board reference, its change listeners, its log label, and the `no-board` code (ADR-0194). The client reads the reference at each request and also offers `requestRoot`, `requestOn`, and `requestBytes`, which returns the reply body and its content type. |
| `registerBoardTools`, `registerBatchTools`, `registerSummaryTools` | `src/tools/boards.ts`, `src/tools/batch.ts`, `src/tools/summary.ts` | Register the board tools, `add_stickies`, and `get_board_summary` |
| `registerImageTools`, `imageQuery`, `DEFAULT_IMAGE_SIDE` | `src/tools/image.ts` | Registers `get_board_image`, its query string, and the default longest side of 1,568 pixels (ADR-0203) |
| `registerReportTools`, `fitReport(text, max)`, `DEFAULT_REPORT_CHARS`, `MAX_REPORT_CHARS` | `src/tools/report.ts` | Registers `get_board_report`, cuts a long report at a line end, and holds the default of 50,000 and the cap of 200,000 characters (ADR-0208) |
| `registerPivotalTools` | `src/tools/pivotal.ts` | Registers `add_pivotal_event`, the deprecated `set_pivotal_label`, and `arrange_board` (ADR-0197, ADR-0198) |
| `readBoard`, `summariseBoard`, `SUMMARY_UNTRUSTED`, `DEFAULT_SUMMARY_CHARS`, `SUMMARY_TEXT_CHARS`, `NEAR_RADIUS` | `src/summary.ts` | Read the open board and write its plain-text summary |
| `registerFacilitation`, `GUIDE_URI`, `SUMMARY_URI` | `src/facilitation.ts` | Registers the six prompts and the two resources |
| `METHOD_GUIDE` | `src/methodGuide.ts` | The method guide text |
| `logCanvas` | `src/result.ts` | The log field `canvas`: the open board, or `none` |
| `createMcpServer` | `src/server.ts` | Builds the server with every tool. `close()` runs each disposer, then closes the server. |
