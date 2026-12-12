---
title: "Scope - Re-invite keeps streams"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.23"
---
# Scope - Re-invite keeps streams

**Feature:** 0000068-reinvite-keeps-streams
**Version:** 0.24.23

## In Scope

- The `unchanged` outcome of `putInvite` (REQ-001, ADR-0084).
- The close cause on `closeConnections` (REQ-002).
- The `openapi.yaml` text for the invite route.
- Their tests and docs.

## Out of Scope

- The MCP feed's handling of 4401. ADR-0034 fixes it, and it still fits a real loss of access.

## Deferred

- None.
