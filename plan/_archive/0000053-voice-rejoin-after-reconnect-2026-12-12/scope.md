---
title: "Scope - Voice rejoin after reconnect"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.8"
---
# Scope - Voice rejoin after reconnect

**Feature:** 0000053-voice-rejoin-after-reconnect
**Version:** 0.24.8

## In Scope

- The voice manager in `src/canvas-web/src/voice.ts` (REQ-001, REQ-002, ADR-0069).
- The transport wiring in `src/canvas-web/src/CanvasPage.tsx`.
- Their tests and the canvas-web docs.

## Out of Scope

- Server voice code, which already accepts a repeat join.
- Chat and History catch-up after a reconnect, row 0000054.

## Deferred

- None.
