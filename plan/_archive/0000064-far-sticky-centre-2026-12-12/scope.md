---
title: "Scope - Far sticky centring"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.19"
---
# Scope - Far sticky centring

**Feature:** 0000064-far-sticky-centre
**Version:** 0.24.19

## In Scope

- `MAX_COORDINATE` and its checks in board-model (REQ-001, ADR-0080).
- The range in `openapi.yaml` for sticky inputs.
- The move clamp in canvas-web (REQ-002).
- The MCP coordinate schema (REQ-003).
- Their tests and docs.

## Out of Scope

- Moving stickies that a canvas already holds past the range. That would change stored data.
- The stored-document check, which keeps finite only so older canvases keep syncing.
- The chat point range of 1e10 (ADR-0035), which no view centring uses.

## Deferred

- None.
