---
title: "Scope - Proximity text chat"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.15.0"
---
# Scope - Proximity text chat

**Feature:** 0000024-proximity-text-chat
**Version:** 0.15.0

## In Scope

- Shared chat constants and checks in board-model: radius 1,000, text of 1 to 500 code points, points within 1e10 (REQ-001).
- A chat store in sync-server memory: 200 messages and 24 hours per canvas, 10 messages per 10 s per actor (REQ-001, ADR-0035).
- A stateless `chat` push to every browser of the canvas (REQ-001).
- A chat panel behind a **Chat** button, with a near filter, an empty state, keyboard sending, and a note on who can read chat (REQ-002).
- The view centre from `StickyScene` (REQ-002).
- Routes `POST` and `GET /api/v1/canvases/{canvasId}/chat` in the OpenAPI file (REQ-003).
- MCP tools `send_chat` and `read_chat`, and their section in `docs/agent-mcp.md` (REQ-004).
- A Playwright test with two near browsers, a far browser, and an agent (REQ-002).

## Out of Scope

- Voice chat. Row 22 covers it.
- Direct messages, message edits, and message deletes.
- Chat on the agent event stream.
- Chat that survives a server restart.
- Chat in the canvas history or the JSON export.

## Deferred

- None.
