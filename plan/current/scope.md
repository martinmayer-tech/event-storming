---
title: "Scope - Storage error codes"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.18.1"
---
# Scope - Storage error codes

**Feature:** 0000038-storage-error-codes
**Version:** 0.18.1

## In Scope

- `storage-error` logs for the Postgres tutorial progress store and the history page read (REQ-001, ADR-0052).
- One shared `errorCode` helper for the stores.

## Out of Scope

- The history recorder's `history-write-failed` line, which already holds a code.
- The memory stores, which make no query.
- A change to the 500 answer.

## Deferred

- None.
