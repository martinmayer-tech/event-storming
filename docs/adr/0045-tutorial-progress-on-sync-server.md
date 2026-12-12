---
title: "ADR 0045: Tutorial progress on the sync server"
summary: "The sync server keeps one tutorial progress record per subject and canvas in a new table, and the page pulls it into localStorage at start."
status: "accepted"
component: "sync-server"
version: "0.23.0"
---
# ADR-0045 - Tutorial progress on the sync server

**Feature:** 0000032-tutorial-progress-sync
**Decided by:** agent
**Date:** 2026-12-12T01:41:24Z

## Context

Tutorial progress lives in localStorage, per subject and canvas (ADR-0038, ADR-0044). A learner on another browser starts again. The fifth goal asks progress to follow the person. The panel reads its store synchronously at mount.

## Decision

- Migration 005 adds the table `tutorial_progress`, keyed by canvas and subject, with the version 3 record as jsonb. Proposal M-008 records it. The change only adds a table, so the agent decides it under Hard Limit 3.
- `GET` and `PUT /api/v1/canvases/{canvasId}/tutorial-progress` read and write the caller's own record. The subject comes from the verified token.
- Any member may call both routes, viewers included, because progress never changes the canvas. Agents get 403, as on the voice route (ADR-0036).
- The server checks the record shape and caps the body at 256 KiB. The browser parses each server record with the ADR-0044 loader as well.
- The page start pulls the server record beside `openCanvas` and writes it to localStorage. The panel keeps its synchronous store.
- The server record wins at page start. With none on the server, the browser uploads its own record once.
- Each save writes localStorage, then sends the record to the server. One call runs at a time, and only the latest waiting record goes next.
- A call that fails, or takes over 2 s, leaves the browser copy in charge.
- Sign-out clears the browser copy only (ADR-0038). Deleting the canvas deletes its server records.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Store progress in the Yjs document | No new table or route | Every member could read every record. It grows the shared document. | Breaks the own-record rule |
| An async store in the panel | No pull at page start | The panel would render the welcome step, then jump | A visible jump on each load |
| Newest record wins by timestamp | Keeps offline progress | Browser clocks differ, and the record carries no time today | More parts for a rare case |
| Delete the server record at sign-out | Matches the browser rule | Progress would no longer follow the person | Contradicts the roadmap row |

## Consequences

**Positive:**
- Progress follows the person to any browser, and the panel code stays the same.

**Negative:**
- A learner who went further offline in one browser can lose those steps when another browser's record wins.

## Related ADRs

- ADR-0036 - related-to
- ADR-0038 - related-to
- ADR-0042 - related-to
- ADR-0044 - extends
