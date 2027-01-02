---
title: "Test Coverage: Agent MCP Server"
summary: "The tests that cover the agent MCP server."
status: "active"
version: "0.16.18"
---
# Test Coverage - Agent MCP Server

**Component:** agent-mcp
**Suites:** Vitest. Integration tests start a real sync server with memory storage on a free port and link an SDK client.

| File | Tests | Needs |
|------|-------|-------|
| `src/agent-mcp/test/config.test.ts` | 22 | 18 need nothing. 4 spawn `src/main.ts` through `tsx` and 1 of them starts a sync server. |
| `src/agent-mcp/test/api-client.test.ts` | 11 | Nothing. A local HTTP server answers, stalls, or stops part way. |
| `src/agent-mcp/test/sticky-tools.test.ts` | 10 | A sync server and a Yjs client |
| `src/agent-mcp/test/canvas-file-tools.test.ts` | 5 | A sync server |
| `src/agent-mcp/test/change-feed.test.ts` | 19 | 17 use a fake stream and fake timers. 2 open a real socket to a sync server. |
| `src/agent-mcp/test/changes-tool.test.ts` | 3 | A sync server and a Yjs client |
| `src/agent-mcp/test/activity-tools.test.ts` | 10 | Nothing. A stub HTTP server answers in the `openapi.yaml` shapes. |
| `src/agent-mcp/test/phase-tools.test.ts` | 7 | Nothing. A stub HTTP server keeps one canvas and answers in the `openapi.yaml` shapes. |
| `src/agent-mcp/test/chat-tools.test.ts` | 19 | Nothing. A stub HTTP server keeps the messages and answers in the `openapi.yaml` shapes. |
| `src/agent-mcp/test/conversation-tools.test.ts` | 3 | Nothing. A stub HTTP server answers the conversation routes in the `openapi.yaml` shapes (ADR-0216). |
| `src/agent-mcp/test/bin.test.ts` | 2 | A sync server. The SDK `StdioClientTransport` starts the bin with `node`. |
| `src/agent-mcp/test/docs.test.ts` | 16 | Nothing. It reads `docs/agent-mcp.md`, `docs/api-index.md`, `docs/agent-api.md`, `README.md`, `openapi.yaml`, `interface-contract.md`, and this file. |
| `src/agent-mcp/test/token-renewal.test.ts` | 9 | Nothing. A fake `fetch` and a fake stream answer. |
| `src/agent-mcp/test/token-source.test.ts` | 20 | Nothing. A fake `fetch` answers the token endpoint. The 2 redirect cases start small HTTP servers. |
| `src/agent-mcp/test/board-object-tools.test.ts` | 2 | A sync server and a Yjs client (ADR-0190) |
| `src/agent-mcp/test/workshop-tools.test.ts` | 6 | Nothing. A stub HTTP server answers in the `openapi.yaml` shapes (ADR-0191, ADR-0193). |
| `src/agent-mcp/test/board-tools.test.ts` | 20 | 5 need nothing. 14 start a sync server, and 1 starts the bin over stdio against it (ADR-0194). |
| `src/agent-mcp/test/summary.test.ts` | 17 | Nothing. A fake client answers the seven routes (ADR-0194). |
| `src/agent-mcp/test/facilitation.test.ts` | 11 | 8 start a sync server. 3 read the method guide and need nothing (ADR-0194, ADR-0198). |
| `src/agent-mcp/test/bundle5-path.test.ts` | 1 | A sync server and a small web server with the discovery file. The SDK `StdioClientTransport` starts the bin from another folder with the bare web address (ADR-0194, ADR-0196). |
| `src/agent-mcp/test/address.test.ts` | 18 | Nothing. It parses each address form (ADR-0196). |
| `src/agent-mcp/test/resolve.test.ts` | 18 | Nothing. A fake `fetch` answers from a table and records each request (ADR-0196). |
| `src/agent-mcp/test/batch-v2-tools.test.ts` | 6 | A sync server and a Yjs client (ADR-0197) |
| `src/agent-mcp/test/pivotal-tools.test.ts` | 11 | A sync server and a Yjs client (ADR-0197, ADR-0198) |
| `src/agent-mcp/test/summary-links.test.ts` | 11 | Nothing. A fake client answers the routes (ADR-0197, ADR-0198). |
| `src/agent-mcp/test/team-token-error.test.ts` | 3 | A sync server (ADR-0197) |
| `src/agent-mcp/test/bundle7-path.test.ts` | 1 | A sync server and a small web server with the discovery file. The SDK `StdioClientTransport` starts the bin with a board token (ADR-0197). |
| `src/agent-mcp/test/freeform-guidance.test.ts` | 8 | Nothing. An in-memory link to a server with no board (ADR-0199). |
| `src/agent-mcp/test/summary-event-links.test.ts` | 6 | Nothing. The summary reads a fixed board (ADR-0202). |
| `src/agent-mcp/test/stale-lane-text.test.ts` | 3 | Nothing. An in-memory link to a server with no board, and the two doc pages (ADR-0202). |
| `src/agent-mcp/test/board-image-tool.test.ts` | 4 | 2 need nothing. 2 start a sync server and call the tool over an in-memory link (ADR-0203). |
| `src/agent-mcp/test/summary-reactions.test.ts` | 4 | Nothing. The summary reads a fixed board (ADR-0206). |
| `src/agent-mcp/test/format-guide.test.ts` | 10 | Nothing. The summary reads a fixed board, and the tools call a fake API (ADR-0207). |
| `src/agent-mcp/test/board-report-tool.test.ts` | 2 | 1 needs nothing. 1 starts a sync server and calls the tool over an in-memory link (ADR-0208). |
| `src/agent-mcp/test/sticky-lock-error.test.ts` | 2 | Nothing. The tools call a fake API (ADR-0209). |
| `src/agent-mcp/test/snapshot-tools.test.ts` | 3 | 1 needs nothing. 2 start a sync server (ADR-0210). |
| `src/agent-mcp/test/server-version.test.ts` | 2 | Nothing. They read the version through a fake `fetch` (0000213). |
| `src/agent-mcp/test/item-tools.test.ts` | 3 | 2 start a sync server. The schema test needs nothing (ADR-0240). |
| `src/agent-mcp/test/connector-layout-tools.test.ts` | 5 | They start a sync server (ADR-0243, ADR-0246). |
| `src/agent-mcp/test/search-tags-tools.test.ts` | 3 | They start a sync server (ADR-0248 to ADR-0250). |
| `src/agent-mcp/test/rich-content-tools.test.ts` | 3 | They start a sync server with a memory file store (ADR-0252 to ADR-0255). |
| Total | 339 | 248 unit, 91 integration |

`board-image-tool.test.ts` covers 0000197 (ADR-0203). The tool asks for a PNG at 1,568 pixels by default and passes each option. A viewer token gets an image item and its size. A frame area with no `id`, or a frame the board lacks, gets a tool error. The tool count tests counted the new tool.

`board-report-tool.test.ts` covers 0000196 (ADR-0208). A viewer token gets the Markdown report and the CSV after the untrusted-data line. A long report ends at a line end with a note. The tool count tests counted the new tool.

`snapshot-tools.test.ts` covers 0000198 (ADR-0210). An editor token saves two snapshots, and a viewer token lists, reads, and compares them. `get_board_image` and `get_board_report` take a `snapshot_id`. A viewer token can't save or delete, and a deleted snapshot gets `404 snapshot-not-found`. The read tools mark their text as untrusted.

`sticky-lock-error.test.ts` covers 0000206 (ADR-0209). The API client reads `heldBy` from a 423 body and caps it at 64 code points. `update_sticky` and `delete_sticky` get a tool error that quotes the holder, marks the name as untrusted, and says to wait.

`summary-reactions.test.ts` covers 0000204 (ADR-0206). The summary lists the stickies with reactions, most reacted first, says when none has one, and says when the facilitator hides them. `get_board_image` passes the `reactions` include part.

`format-guide.test.ts` covers 0000205 (ADR-0207). The summary gives the format guide near its top, reads the owner's ticks, and suggests the next format. The method guide covers the three formats. `add_sticky` and `add_stickies` add `formatNote` for a kind outside the format and land every sticky. Every prompt carries the format rule.

`summary-event-links.test.ts` also covers 0000202 (ADR-0204). The summary names a pivotal event for a hotspot in its own column, and the next event for one in the next column. `board-tools.test.ts` now expects a pivotal event's stickies below in its own column.

`summary-event-links.test.ts` and `stale-lane-text.test.ts` cover 0000192 (ADR-0202). The summary names a hotspot's and an opportunity's event by the batch link while the sticky stays in that column. No tool or doc names the removed lane, and the deprecated fields stay. `pivotal-tools.test.ts` now checks a free column across lanes, and `bundle7-path.test.ts` counts the pivotal event as a batch of its own.

`address.test.ts` and `resolve.test.ts` cover 0000186 (ADR-0196). The four forms of a domain address resolve to its sync server, and the four local forms resolve too. The resolver refuses a discovery file that names another domain, a lookalike suffix, plain http, or another API version. No health or discovery request carries an Authorization header or a cookie. `config.test.ts` now expects a closed port to stop the start and name the address.

`freeform-guidance.test.ts` covers U4 and U8 of 0000199 (ADR-0199). The pivotal prompt is about pivotal events alone. The prompts and the method guide treat a freeform timeline as the norm, with lanes only on request and connectors rare. Every prompt and guide asks for two to five words for an event. Detail goes to a note or a glossary sticky. `add_pivotal_event` names the dashed boundary line.

`freeform-guidance.test.ts` also covers 0000200 (ADR-0200). Every prompt, the method guide, and `add_stickies` call a dense, slightly messy wall normal. `arrange_board` says it keeps no overlap and runs only when people ask for a tidy board. `pivotal-tools.test.ts` checks that a new pivotal event steps by the drawn width plus 8. `batch-v2-tools.test.ts` and `board-tools.test.ts` allow for the seeded offsets.

`test/harness.ts` starts the sync server, claims the canvas as owner, issues agent tokens, and links SDK clients through `InMemoryTransport`. It gives the sync server a fake proximity service, so the chat tools reach it (ADR-0213).

`activity-tools.test.ts` covers REQ-005 of 0000009. `get_history` pages with `next`, and refuses 5 bad inputs with no request. Both tools carry `readOnlyHint` and the untrusted-data note. A revoked token gets `401 invalid-token` from both. `bin.test.ts` and `sticky-tools.test.ts` check that the server lists all 63 tools.

`sticky-tools.test.ts` covers 0000064. `add_sticky` and `update_sticky` show the coordinate range in their schemas and refuse a far coordinate before any call to the sync server (ADR-0080).

The same file covers 0000081 (ADR-0097). The sticky tools refuse text or a note of 251 emoji with no request. The server stores 250 emoji and a note of 500 letters.

The same file covers 0000090 (ADR-0106). The advertised `id` pattern of `get_sticky`, `update_sticky`, and `delete_sticky` accepts upper and lower case. It refuses a non-hex letter. `get_sticky` reads a sticky stored under an upper-case id.

`docs.test.ts` covers 0000095 (ADR-0111). Each tool count in `README.md`, `docs/agent-mcp.md`, `interface-contract.md`, and this file must equal the tool list. The README must name both chat tools.

`docs.test.ts` covers 0000109 (ADR-0125). The `import_canvas` example in `docs/agent-mcp.md` must pass `parseCanvasJson`.

`phase-tools.test.ts` covers REQ-005 of 0000010. An agent reads and sets the phase, and a viewer gets `403 read-only`. The tool list carries the phase hints, and the `set_phase` description says the phase refuses no kind. `list_stickies` with `kind: hotspot` sends the kind filter, and notes travel through `add_sticky` and `update_sticky`. Bad input stays local, and a revoked token reads `401 invalid-token` with no token in any output.

The same file covers the workshop format tools of ADR-0198. `get_format` and `set_format` call the `/format` route, and a viewer gets `403 read-only`. The descriptions of `get_phase` and `set_phase` start with "Deprecated", and both tools still work over `/phase`.

`pivotal-tools.test.ts`, `batch-v2-tools.test.ts`, and `bundle7-path.test.ts` cover the deprecated label fields of ADR-0198. An old label marks the event pivotal, and no sticky stores the text. `set_pivotal_label` with a null label changes nothing. The tool descriptions ask for only the 4 or 5 most significant events. `summary-links.test.ts` checks the phases as unnamed spans between pivotal events. `facilitation.test.ts` checks that the prompt and the method guide ask for 4 or 5 real events.

`src/e2e/tests/agent-mcp.spec.ts` adds 1 Playwright test. A signed-in browser and an MCP agent over stdio edit one canvas.

`change-feed.test.ts` covers 0000020. When the timer fires 0.13 ms before the deadline, `wait` arms it again. A 300 ms wait with no event does not end early. An event still ends a re-armed wait at once.

`change-feed.test.ts` covers 0000117 (ADR-0133). A refused upgrade with 403 `forbidden` ends access at once, and `get_changes` returns `401 access-lost`.

`token-source.test.ts` and `token-renewal.test.ts` cover 0000023. The source renews 60 s before expiry through the discovered endpoint and keeps a rotated refresh token. A short token renews at half its life (ADR-0141). After a 401, the process renews once and retries. After a 4401 close or a 401 refusal, the feed renews once and reconnects. A refused grant keeps the access-lost behaviour. No log line holds a token.

The same files cover 0000058 (ADR-0074). A 400 or 401 answer reads `refused`, while a thrown fetch or a 503 reads `unreachable`. After an unreachable renewal, the feed reconnects on its backoff. The next refusal renews the token.

`chat-tools.test.ts` covers REQ-004 of 0000024. `send_chat` posts the body, and `read_chat` reads near a point after a cursor. Bad input stays local. A rate refusal reads `429 rate-limited`. The descriptions carry the untrusted-data note.

`chat-tools.test.ts` covers 0000110 (ADR-0126). `read_chat` with x alone or y alone gets the SDK text `MCP error -32602: Input validation error` and sends no request.

`chat-tools.test.ts` covers 0000132 (ADR-0147). `send_chat` posts the normalised text, so padded text reaches the server trimmed.

`token-source.test.ts` covers 0000140 (ADR-0156). A plain `http` endpoint on another host gets no refresh token. No redirect carries the token to a second address.

`config.test.ts` covers 0000115 (ADR-0131). A base URL or issuer with a query, a fragment, or user info gets the one-line config error.

The same file covers 0000063 (ADR-0079). `send_chat` sends 300 emoji. It also sends 500 letters with spaces around them. It refuses 501 emoji with no request.

The same file covers 0000107 (ADR-0123). `send_chat` sends 665 code points, which count as 499 once each CRLF turns into a line feed. It refuses whitespace-only text, U+0001, and NEL with no request.

The same file covers 0000074 (ADR-0090). `read_chat` takes its returned cursor as a number and reads only newer messages. It refuses -1, 1.5, and a 16-digit number with no request.

`activity-tools.test.ts` covers 0000078 (ADR-0094). `get_history` refuses a `before` one above 9223372036854775807 with no request. It sends a `before` at that bound.

`config.test.ts` covers 0000034. A module probe, `test/fixtures/module-probe.mjs`, records each module a start resolves. A config error loads `src/config.ts` and no MCP SDK or server module. The block runs one untimed start before the two 2 s checks, so they time a warm start (ADR-0048).

`api-client.test.ts` covers 0000037. A server that never answers ends the call with `0 timeout` at the limit. A body that stops part way does the same. A refused connection keeps `0 unreachable` (ADR-0051).

`workshop-tools.test.ts` covers U3 of 0000175 (ADR-0191). `get_workshop` reads the workshop route, and an open vote carries no results. Results appear after the reveal. The tool is read-only, and its description explains hidden votes and untrusted text. `add_sticky` and `update_sticky` pass `validated` and `resolved` to the request body. A non-boolean mark sends no request, and a revoked token reads `401 invalid-token`.

The same file covers U2 of 0000176 (ADR-0193). `add_sticky` takes the `glossary` kind, and both sticky tools pass `rephrase` to the request body. A non-boolean `rephrase` sends no request. Both schemas list `rephrase` as a boolean, and both descriptions name it. `sticky-tools.test.ts` checks that the kind enum holds 13 kinds.

`board-tools.test.ts` covers U4 of 0000183 (ADR-0194). A config with no canvas parses, and a bad canvas still fails. With no open board, the client answers `400 no-board` and sends nothing. `create_board` with a team token creates, names, and opens a board, and `add_sticky` lands there. `list_boards` lists the token's boards, and `open_board` moves the open board and the change feed. A board the token cannot reach keeps the open board. A canvas token gets `403 team-token-required` with the team token hint, and a viewer team token gets `403 read-only`. `add_stickies` lays out a timeline as one batch and keeps a given `x` and `y`. It refuses 201 stickies or a bad event link with no request. The bin starts with no canvas and logs `canvas` as `none`.

`summary.test.ts` and `facilitation.test.ts` cover U5 of 0000183 (ADR-0194). The summary starts with the untrusted-data line, counts kinds, and orders events by lane and x. It marks pivotal and validated events, lists hotspots, opportunities, the vote, and agent batches, and gives wrap-up hints. It cuts text to 80 characters and stays under its size limit. `get_board_summary` is read-only. The six prompts and two resources list and read, each prompt names `add_stickies`, and the method guide names every kind and step. With no open board, the prompts and the summary resource say so.

`bundle5-path.test.ts` covers REQ-010 of 0000183 (ADR-0194). The bin starts from another folder with a team token and no canvas. It creates a board, seeds a timeline through a prompt and `add_stickies`, structures it, and reads a summary.

`docs.test.ts` covers REQ-009 of 0000183. `docs/agent-mcp.md` names every prompt and resource, explains team tokens and batches, and shows the Claude Code and Claude Desktop setup with a team token.

`batch-v2-tools.test.ts`, `pivotal-tools.test.ts`, `summary-links.test.ts`, and `team-token-error.test.ts` cover REQ-005 of 0000191 (ADR-0197). `add_stickies` builds lanes, keyed stickies, connectors, a frame, and a pivotal label in one batch. It refuses bad keys, ends, frames, and labels with no request. `add_pivotal_event`, `set_pivotal_label`, and `arrange_board` work, and `pivotal: false` clears the label. The summary lists connector ends, each hotspot's event, pivotal labels in order, and agent batches. A board token on `list_boards` and `create_board` gets the team token hint.

`bundle7-path.test.ts` covers AC-6 of REQ-005. The bin starts over stdio with a board token and a web address with no scheme. It builds a flow in one batch, adds and renames pivotal events, tidies the board, reads the links back, and meets the team token error.

`conversation-tools.test.ts` covers the direct and group chat tools (ADR-0216). Each tool calls its route, and the read tools mark their text as untrusted. A conversation that the token is not in answers as an error. An empty message or a bad id sends no request. The tool count tests expect 63 tools.

`item-tools.test.ts` covers REQ-002 of 0000233 (ADR-0240). An editor token adds a diamond and a highlighter stroke, lists, edits, and deletes items, and a page holds each write. A field of another type answers with the broken rule. A viewer token lists items and cannot add one. The schema lists the 8 shapes, the 12 colours, the pen and highlighter, and the flat point list.

`rich-content-tools.test.ts` covers REQ-006 of 0000245. An agent uploads an image and a file and places each as an item. An HTML file sent as an image gets `415 unsupported-type`, and bad base64 gets `400 invalid-base64`. `add_link` adds a card with the fetched title through a fake fetcher. `set_table_cells` writes one cell, and `add_stickies_from_text` drops the list numbers. Markup text comes back as typed.
