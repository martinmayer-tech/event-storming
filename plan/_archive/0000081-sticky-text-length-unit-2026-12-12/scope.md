---
title: "Scope - Sticky text length unit"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.36"
---
# Scope - Sticky text length unit

**Feature:** 0000081-sticky-text-length-unit
**Version:** 0.24.36

## In Scope

- The MCP text and note schemas (REQ-001, ADR-0097).
- Their tests, and the docs that state the sticky limit.

## Out of Scope

- A change of the stored-data rule to code points. board-model, the server, and the browser forms keep UTF-16 units.

## Deferred

- None.
