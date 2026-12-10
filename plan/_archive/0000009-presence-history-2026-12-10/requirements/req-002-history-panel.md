---
title: "Requirement: REQ-002 - History panel"
summary: "A browser panel lists the canvas history newest first with paging, live entries, and an Agent badge, checked end to end in Playwright."
status: "active"
version: "0.9.0"
---
# Requirement: REQ-002 - History panel

**Feature:** 0000009-presence-history
**Source:** US-002
**Priority:** must-have

## User Story

As a collaborator, I read the canvas edit history with each actor and agent marks, so that I can trace a change.

## Functional Requirements
- Components: canvas-web for the panel. sync-server for the `history` push. e2e for the browser test.
- The canvas toolbar shows a "History" button. It opens and closes a history panel.
- On open, the panel calls `GET /api/v1/canvases/{canvasId}/history?limit=50` with the person's OIDC token.
- The panel lists entries newest first. Each row shows:
  - the actor's display name, and a text "Agent" badge for an agent
  - the action word: "added" for `add`, "edited" for `update`, "deleted" for `delete`
  - the excerpt as text
  - a relative time, such as "2 min ago", with the ISO time in a `title` attribute
- A canvas with no entries shows "No changes yet".
- When `next` is not null, the panel shows a "Load older" button. It calls the route with `before={next}&limit=50` and appends the older page.
- When `next` is null, the panel hides "Load older".
- For each new or merged entry, sync-server sends `{ "type": "history", "entry": {...} }` as a stateless push to every browser of the canvas.
- The panel puts a new entry at the top. A pushed entry with a known id replaces that row in place.
- A history entry reaches a connected browser with p95 below 2 s on a local run.
- A failed history read shows "History is unavailable" in the panel. The canvas stays editable.
- Test: Vitest unit tests for the panel. One Playwright test in which a person sees an agent in presence and history.
  - The agent writes through the REST API or through the MCP server.

## Acceptance Criteria
- [ ] AC-1: An empty canvas reads "No changes yet"
  - Given a new canvas with no history entries
  - When the person opens the history panel
  - Then the route returns `{"entries": [], "next": null}`
  - And the panel shows "No changes yet" and no "Load older" button
- [ ] AC-2: Rows, paging, and live entries
  - Given a canvas with 120 history entries
  - When the person opens the panel and presses "Load older" twice
  - Then the panel shows 50, then 100, then 120 rows, newest first, and hides "Load older" after the third page
  - And each row shows name, badge for an agent, action word, excerpt, and a relative time with the ISO time in `title`
  - And a new edit by another actor appears at the top with p95 below 2 s, with no reload
- [ ] AC-3: A person sees an agent in presence and history
  - Given a Playwright browser signed in as a person, with the canvas open
  - When an editor agent token named "Summariser" adds a sticky "Order placed" through the REST API or MCP
  - Then the presence list shows "Summariser" with an "Agent" badge
  - And the history panel's top row reads "Summariser", "Agent", "added", and "Order placed"

## Dependencies
- REQ-001: the display name, the presence list, and the stateless push channel
- REQ-003: the history entries
- REQ-004: the history route
- REQ-005: the MCP path, when the e2e test uses it

## Input Validation

- [ ] Input source: history entries from the route and the `history` push, with excerpts that other people and agents wrote
- [ ] Allowed character pattern: any characters. The panel renders names and excerpts as text, never as HTML.
- [ ] maximum length: 80 characters per excerpt, 64 per name, 100 entries per page
- [ ] Failure behaviour: the panel drops a push with a bad shape. A failed read shows "History is unavailable".
- [ ] Logging policy: the browser logs no excerpt and no token
