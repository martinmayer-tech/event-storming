# Changelog (0000024-proximity-text-chat, 11 DEC 2026)

**Feature:** Proximity text chat
**Version:** 0.15.0
**PR:** [#23](https://github.com/martinmayer-tech/event-storming/pull/23). The north-star skill sets the link in its post-merge commit.

## What changed

- `board-model` adds the chat rules: `CHAT_RADIUS` of 1,000 canvas units, text of 1 to 500 code points, and `isNearChat`.
- `sync-server` keeps chat in memory, with 200 messages and 24 hours per canvas.
- New routes: `POST` and `GET /api/v1/canvases/{canvasId}/chat`. Each actor may send 10 messages in 10 s, and the next gets 429 `rate-limited`.
- Each new message reaches the browsers of the canvas as a `{type: "chat"}` push.
- `canvas-web` adds a **Chat** panel. It lists the messages near the view centre and sends from that point. Enter sends, and Shift+Enter adds a line.
- `agent-mcp` adds the `send_chat` and `read_chat` tools, so it now serves 14 tools.
- ADR-0035 records the decisions. Chat stays out of the history, the event stream, and every log line.

## Why

The third goal clears the open backlog, which holds the proximity chat entries from the human's whiteboard experiment. Collaborators near each other on the canvas now chat in text, and agents reach chat through the API. Voice in 0000025 reuses the same near radius.

## Deviations

- `docs/agent-api.md` gained a chat section. Its word limit rose from 3,500 to 3,800.
- `docs/agent-mcp.md` gained a chat section. Its word limit rose from 2,500 to 2,700.
- `src/canvas-web/src/main.tsx` builds the chat client. The plan had not listed it.
- The test impact scan missed the tool counts in `phase-tools.test.ts` and `sticky-tools.test.ts`. The agent updated both.

## Validation results

- Chromium against a real sync server and Keycloak: a near agent message showed, a far one never showed, and Enter sent from the view centre.
- REST: a viewer may post, a revoked token got 401, a non-member 403, and the 11th post in 10 s got 429.
- The MCP bin listed 14 tools, and `send_chat` and `read_chat` made a round trip.
- No server log line held chat text.
- The clean clone passed 888 tests and skipped 1.

## Skipped phases

None.
