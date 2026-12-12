---
title: "Scope - Panel catch-up after reconnect"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.9"
---
# Scope - Panel catch-up after reconnect

**Feature:** 0000054-panel-catch-up-after-reconnect
**Version:** 0.24.9

## In Scope

- `ChatPanel` and `HistoryPanel` in `src/canvas-web/src/` (REQ-001, REQ-002, ADR-0070).
- Their wiring in `CanvasPage.tsx`, their tests, and the canvas-web docs.

## Out of Scope

- A closed panel, which lists afresh when it opens.
- Server routes, which already take the cursors.

## Deferred

- None.
