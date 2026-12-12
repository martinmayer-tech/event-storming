---
title: "Scope - Sticky id case"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.18.4"
---
# Scope - Sticky id case

**Feature:** 0000061-sticky-id-case
**Version:** 0.18.4

## In Scope

- Id case in `src/board-model/src/canvasJson.ts` (REQ-001, ADR-0077).
- The sticky lookup in `src/sync-server/src/canvasApi.ts` (REQ-002, ADR-0077).
- Their tests and docs.

## Out of Scope

- Rewriting stored upper-case keys. That would rename data in live canvases.
- The Yjs schema check, which still accepts either case so older canvases keep syncing.

## Deferred

- None.
