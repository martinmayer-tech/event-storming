---
title: "Scope - Silent renewal retry"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.12"
---
# Scope - Silent renewal retry

**Feature:** 0000057-silent-renewal-retry
**Version:** 0.24.12

## In Scope

- `RenewalError` and `renew` in `src/canvas-web/src/auth.ts` (REQ-002, ADR-0073).
- The refusal handling and retry in `src/canvas-web/src/session.ts` (REQ-001, ADR-0073).
- Their tests and the canvas-web docs.

## Out of Scope

- The MCP change feed renewal, which row 0000058 covers.

## Deferred

- None.
