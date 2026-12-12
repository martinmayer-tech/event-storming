---
title: "Scope - Chat spec position race"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.1"
---
# Scope - Chat spec position race

**Feature:** 0000051-chat-spec-position-race
**Version:** 0.24.1

## In Scope

- The `open` helper in `src/e2e/tests/chat.spec.ts` and `src/e2e/tests/voice.spec.ts` (REQ-001, ADR-0067).
- The e2e coverage and quirks docs.

## Out of Scope

- App code. A key before the scene starts still drops, as `StickyScene.tsx` sets.
- Other specs. None pans the Canvas view before it checks the scene.

## Deferred

- None.
