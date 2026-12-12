---
title: "Scope - Chat reset after a restart"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.15"
---
# Scope - Chat reset after a restart

**Feature:** 0000060-chat-seq-reset-after-restart
**Version:** 0.24.15

## In Scope

- Reset handling in `src/canvas-web/src/ChatPanel.tsx` (REQ-001, ADR-0076).
- Its tests and the canvas-web docs.

## Out of Scope

- A server epoch field on chat messages. It would change the chat route and the push.
- Stored chat. The server keeps chat in memory by design (ADR-0035).

## Deferred

- None.
