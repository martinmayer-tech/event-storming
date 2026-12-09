---
title: "Scope - EventStorming stickies"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.2.0"
---
# Scope - EventStorming stickies

**Feature:** 0000002-eventstorming-stickies
**Version:** 0.2.0

## In Scope

- An additive `kind` field on each sticky, with `domain-event` as the default for old stickies (ADR-0007).
- `updateSticky` and `deleteSticky` in `board-model`, plus an optional `kind` on `addSticky`.
- Eight kinds with the colours, sizes, and text labels of ADR-0006.
- A "Sticky kind" palette and a "Legend" list on the canvas page.
- An edit form for text, kind, and position, plus an "Edit" and a "Delete" button on each listed sticky.
- A drag on the PixiJS canvas that writes the end position once.
- A Playwright suite with two clients that edit, move, and delete stickies.
- The migration proposal `src/sync-server/docs/migrations/proposed-add-sticky-kind.md` and the updated data contract.

## Out of Scope

- Pan and zoom (row 3).
- Undo of a delete. The edit history of row 9 owns it.
- Technology notes and EventStorming phases (row 10).
- Arrow-key moves of a sticky. Row 11 owns full keyboard coverage. The position fields serve keyboard users now.
- Server-side checks of the `kind` value. Backlog entry 0000013 holds them for row 7.

## Deferred

- Full keyboard coverage and axe checks (row 11). Blocks the accessibility quality-bar claim.
- A check of the colours against eventstorming.com, once the site is reachable. Blocks a full EventStorming fidelity claim.
- Persistence of the `kind` field in PostgreSQL (row 4). Blocks restart survival of kinds.
