---
title: "Scope - Event stream expiry test"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.18.4"
---
# Scope - Event stream expiry test

**Feature:** 0000049-event-stream-expiry-test
**Version:** 0.18.4

## In Scope

- The expiry test in `src/sync-server/test/events.test.ts` (REQ-001, ADR-0065).

## Out of Scope

- Server code. The server behaves as ADR-0016 sets.
- The other short-token tests, which keep at least 1 s of life.

## Deferred

- None.
