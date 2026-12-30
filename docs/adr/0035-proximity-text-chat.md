---
title: "ADR 0035: Proximity text chat"
summary: "Chat messages carry a canvas point, live in sync-server memory, and show to readers within 1,000 canvas units."
status: "partly superseded"
component: "sync-server"
version: "0.15.0"
---
# ADR-0035 - Proximity text chat

**Feature:** 0000024-proximity-text-chat
**Component:** sync-server
**Decided by:** agent
**Date:** 2026-12-11T04:04:04Z
**Status note:** ADR-0213 supersedes the chat store in sync-server memory and the chat push. Chat now runs in the proximity service. The canvas point, the 1,000-unit filter, and the agent routes stay.

## Context

The human asks for text chat between collaborators near each other on the canvas. No component stores a canvas position for an actor. The presence registry lives in memory (ADR-0023). Agents must keep parity with people through REST and MCP (ADR-0021, ADR-0022).

## Decision

- Each message carries a canvas point. A browser sends from its view centre. An agent names a point.
- A reader sees a message when the point lies within 1,000 canvas units of the reader's view centre. `board-model` holds the radius and the checks.
- Proximity filters the view. Every member may read every message through the API. The chat panel says so.
- `sync-server` owns chat and keeps it in memory: at most 200 messages per canvas, each at most 24 hours old. A restart clears it.
- `POST /api/v1/canvases/{canvasId}/chat` sends. Every role may send, because chat does not change the canvas.
- `GET /api/v1/canvases/{canvasId}/chat?after&x&y` reads messages above a sequence number, near a point when the call names one.
- Each actor may send 10 messages per 10 s on one canvas. The 11th gets 429 `rate-limited`.
- The text holds 1 to 500 characters after a trim, with no control character except a line break or tab.
- The server pushes each message to every browser of the canvas as a stateless `chat` message. Each browser filters it.
- Chat stays off the history, the event stream, and the logs.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A `canvas_chat` table in PostgreSQL | Chat survives a restart | Keeps free text from people on disk, and needs a retention job | Proximity chat is a live conversation. Memory keeps the least data. |
| Server-side delivery to near readers only | Far members never receive a message | Needs every reader's live view centre on the server, and members may read the canvas anyway | Adds a position feed for no access gain |
| Positions from each person's cursor | Matches pointer-based chat tools | The canvas shares no cursors, and keyboard users have no pointer | The view centre works for mouse and keyboard |

## Consequences

**Positive:**
- People and agents chat by place with no new table and no new library.

**Negative:**
- A server restart loses chat.
- A member can read far messages through the API. The panel states this.

## Related ADRs

- ADR-0019 - related-to
- ADR-0021 - related-to
- ADR-0022 - related-to
- ADR-0023 - related-to
