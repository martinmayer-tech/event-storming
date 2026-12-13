---
title: "Scope - Presence refused call"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.73"
---
# Scope - Presence refused call

**Feature:** 0000118-presence-refused-call
**Version:** 0.24.73

## In Scope

- The dispatch order, its test, and the docs (REQ-001, ADR-0134).

## Out of Scope

- Calls that pass every 403 check but fail later with 400 or 429. The caller holds a role and acted on the canvas.

## Deferred

- None.
