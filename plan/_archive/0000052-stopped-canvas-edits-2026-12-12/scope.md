---
title: "Scope - Stopped canvas edits"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.7"
---
# Scope - Stopped canvas edits

**Feature:** 0000052-stopped-canvas-edits
**Version:** 0.24.7

## In Scope

- `readOnly` in `src/canvas-web/src/CanvasPage.tsx` (REQ-001, ADR-0068).
- Its page tests and the canvas-web docs.

## Out of Scope

- Chat and voice, which send through their own server routes.
- Sign-out itself, which ADR-0062 sets.

## Deferred

- None.
