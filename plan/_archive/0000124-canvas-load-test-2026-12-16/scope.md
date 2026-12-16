---
title: "Scope - Canvas load test"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.77"
---
# Scope - Canvas load test

**Feature:** 0000124-canvas-load-test
**Version:** 0.24.77

## In Scope

- The load module, its unit tests, `pnpm perf:load`, the report, and the docs (REQ-001, ADR-0139).

## Out of Scope

- A CI gate. The CI scale gate keeps 20 clients.
- Browser rendering under load. The Performance gate covers frame time.

## Deferred

- None.
