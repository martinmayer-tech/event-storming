---
title: "Scope - Single submit for Add agent and Invite"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.10"
---
# Scope - Single submit for Add agent and Invite

**Feature:** 0000055-agent-add-single-submit
**Version:** 0.24.10

## In Scope

- `AgentsSection` and `SharePanel` in `src/canvas-web/src/SharePanel.tsx` (REQ-001, REQ-002, ADR-0071).
- Their tests and the canvas-web docs.

## Out of Scope

- Server-side deduplication of agent tokens.

## Deferred

- None.
