---
title: "ADR 0181: Canvas names and the home page"
summary: "Each canvas holds a name in its Yjs root. The server keeps a summary beside each stored canvas, and the home page at / lists a person's canvases from it."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0181 - Canvas names and the home page

**Feature:** 0000165-canvas-home
**Decided by:** the agent, from the design the human approved
**Date:** 2026-12-27T08:20:00Z

## Context

A canvas had no name. The board showed its id, and `/` opened a new canvas with a random id each time. A person had no way back to a canvas except a saved link. The design handoff gives the app a home page, `Canvases.dc.html`. It lists a person's canvases as cards with a name, a role badge, the phase, and the last change.

## Decision

### The name

- The name lives in the Yjs `canvas` root under the key `name`, beside `phase`. Live sync, offline edits, the viewer's read-only rule, and the update check then cover it with no new path.
- A canvas with no name reads `Untitled canvas`. Nothing writes that default into the document.
- A name holds 1 to 80 code points after a trim. It holds no control character, no line or paragraph separator, no bidi override or isolate, and no lone surrogate. `board-model` owns the rule, and the server checks every Yjs update against it.
- `GET /api/v1/canvases/{canvasId}/name` reads the name for any member or agent token. `PUT` sets it for an editor, an owner, or an editor token. A bad name answers `400 invalid-name`.
- The agent MCP server adds `get_canvas_name` and `set_canvas_name`. It marks the name as untrusted text, because any editor can set it.
- The canvas file carries the name only when the canvas holds one. An import names only a canvas with no name of its own, so an import never renames a board.

### The canvas list

- Migration 008 adds `name`, `phase`, and `preview` columns to `canvas_documents`. Each store writes them from the Yjs state, so the list opens no document.
- A store moves `updated_at` only when the state bytes change. A direct-connection read stores the same bytes again, and without the rule every read would count as a change.
- A row from before the migration holds nulls. The first list read that meets one fills it in from the state.
- `GET /api/v1/canvases` lists every canvas the caller belongs to. It also lists each pending invite to the caller's verified email, marked `invited: true`, because opening such a canvas makes the caller a member. The list holds at most 1,000 entries, newest change first.
- An agent token gets `403 human-only` from the list, because a token binds to one canvas.
- The preview holds up to six sticky kinds, picked evenly from left to right. It holds no sticky text.

### The home page

- `/` shows the home page:
  - the app header, **Your canvases**, and a **New canvas** link
  - the **All**, **Owned by you**, and **Shared with you** filter, and a search box
  - a grid of cards
- **New canvas** goes to `/new`. The app makes a UUID there and replaces the address with `/c/{id}`. The server claims the canvas on the first open, as before, so no create route exists.
- The tutorial and the team page link to `/new` where they linked to `/`.
- An unknown path shows the home page and replaces the address with `/`.
- The board shows the name as its heading. An editor sees a **Rename** button that opens an inline form, and Escape cancels it. A viewer sees the name with no button. The page title reads the name.
- A denied canvas shows the heading `Canvas`, so a person without access never learns the name.

## Alternatives considered

- A name column only, outside the document. Offline edits, live updates, and the viewer rule would each need their own path.
- Reading each document for the list. A person with many canvases would load every document on each visit.
- A create route for **New canvas**. The claim on first open already makes the owner, and a second path would need its own access rules.
- Listing canvases for agent tokens. A token holds one canvas, so the list would hold one entry.

## Consequences

- An old server ignores the `name` key, so a rollback keeps every name in the document.
- The list shows a change only after the store runs, up to 2 s after the edit.
- A canvas that nobody opened since the migration shows its summary after the first list read.
