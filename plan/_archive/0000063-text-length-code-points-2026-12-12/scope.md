---
title: "Scope - Text limits in code points"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.18"
---
# Scope - Text limits in code points

**Feature:** 0000063-text-length-code-points
**Version:** 0.24.18

## In Scope

- The `send_chat` text check in `src/agent-mcp/src/tools/chat.ts` (REQ-001, ADR-0079).
- The **Agent name** check in `src/canvas-web/src/SharePanel.tsx` (REQ-002, ADR-0079).
- Their tests and docs.

## Out of Scope

- Sticky text and note limits. Every side counts UTF-16 units for them, so they agree.
- Server checks, which stay as they are.

## Deferred

- None.
