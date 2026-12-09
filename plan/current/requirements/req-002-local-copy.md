---
title: "Requirement: REQ-002 - Local copy"
summary: "canvas-web keeps a local copy of each canvas in IndexedDB, so unsynced edits survive a reload and sign-out clears them."
status: "active"
version: "0.6.0"
---
# Requirement: REQ-002 - Local copy

**Feature:** 0000006-sync-resilience
**Source:** US-002
**Priority:** must-have

## User Story

As a facilitator, my unsynced edits survive a reload or a closed tab, so that I lose nothing before the next sync.

## Functional Requirements
- Component: canvas-web.
- `src/canvas-web/src/localStore.ts` wraps y-indexeddb 9.0.12. No other module imports y-indexeddb, so the store can change to an `idb-keyval` snapshot store.
- The database name is `es-canvas:{subject}:{canvasId}`. One signed-in subject never reads another subject's copy.
- canvas-web writes the local copy after the first sync with the server. No local copy exists before that.
- On load, canvas-web reads the local copy into the Yjs document before it connects. The provider then sends the unsynced edits to the server.
- The local copy stores the last known role of the subject on that canvas.
- A page that loads while the server is unreachable shows the local copy. It allows edits only when the last known role is owner or editor. A viewer or an unknown role sees the canvas read-only.
- The server still checks every connection and every role. The local role only gates the page.
- Sign-out deletes every local copy in the browser profile, for any subject. A `forbidden` refusal deletes the local copy of that canvas.
- Test: Vitest unit tests cover the store module with a stubbed y-indexeddb provider. Playwright reloads a page with unsynced edits while the server is unreachable.

## Acceptance Criteria
- [ ] AC-1: Unsynced edits survive a reload
  - Given a signed-in editor with a canvas that synced once and a server that is now unreachable
  - When the editor adds a sticky and reloads the page
  - Then the page shows the new sticky from the local copy in database `es-canvas:{subject}:{canvasId}`
  - And the sticky reaches the server within 10 s after the server returns
- [ ] AC-2: An offline load shows the local copy
  - Given a local copy of a canvas, a stored access token that is still valid, and a server that is unreachable
  - When the page loads with a last known role of owner or editor
  - Then the page shows the local copy and allows edits
  - But with a last known role of viewer, or with no role stored, the page shows the local copy read-only
- [ ] AC-3: Sign-out and a `forbidden` refusal clear the local copy
  - Given a subject with local copies of two canvases
  - When the subject signs out
  - Then IndexedDB holds no database for that subject
  - And when the server refuses one canvas with `forbidden`, IndexedDB holds no copy of that canvas

## Dependencies
- y-indexeddb 9.0.12 (approved in the design)
- 0000005-human-auth: the subject claim, sign-out, and the `forbidden` refusal
- REQ-001 sends the restored edits to the server

## Input Validation

- [ ] Input source: the `sub` claim and the canvas id from the URL, both used in the database name
- [ ] Allowed character pattern: canvas id `[a-z0-9-]`. The store encodes the subject with `encodeURIComponent` before use.
- [ ] maximum length: canvas id 64 characters, subject 255 characters
- [ ] Failure behaviour: a failed IndexedDB open logs a warning and the page runs without a local copy
- [ ] Logging policy: the console never shows canvas content or the subject
