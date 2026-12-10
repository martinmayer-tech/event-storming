---
title: "Scope - Presence and history"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.9.0"
---
# Scope - Presence and history

**Feature:** 0000009-presence-history
**Version:** 0.9.0

## In Scope

- A display `name` on `ConnectionContext` and on the REST actor, from verified data only (REQ-001, ADR-0023).
  - A person: `preferred_username`, or "Person " plus the first 8 characters of the subject.
  - An agent: the owner-set token name.
- A presence registry in sync-server memory, one per canvas, fed by Yjs connections, event streams, and REST calls (REQ-001).
- A REST caller that stays present for 60 s after its last call (REQ-001).
- Stateless `presence` and `history` pushes over Hocuspocus to every browser of the canvas (REQ-001, REQ-002).
- A presence list in the canvas toolbar with a text "Agent" badge (REQ-001).
- A history panel behind a "History" button, with 50 entries per page, "Load older", "No changes yet", and live entries (REQ-002).
- A Playwright test in which a person sees an agent in presence and history (REQ-002).
- Migration `004_canvas_history.sql`, an additive table with a 10,000-row cap per canvas (REQ-003).
- A history recorder on every loaded document, with a 5 s merge window per actor and sticky (REQ-003).
- A PostgreSQL history store and a memory history store with one interface (REQ-003).
- Routes `GET /api/v1/canvases/{canvasId}/presence` and `GET /api/v1/canvases/{canvasId}/history` in the OpenAPI file at 0.9.0 (REQ-004).
- MCP tools `list_presence` and `get_history`, and their section in `docs/agent-mcp.md` (REQ-005).

## Out of Scope

- A display name that a client sets, through awareness state or any other channel.
- Live cursors and pointer positions of other people.
- History search and filters by actor, kind, or text.
- Undo or restore from a history entry.
- History of canvas access changes and agent token changes.
- MCP resource subscriptions for presence and history.
- Email addresses in presence, history, or any route response.
- A presence list that survives a restart. Presence rebuilds from live connections.

## Deferred

- History search and filters. Blocked: a person must page back by time to find an older change. The north star needs no more for this row.
