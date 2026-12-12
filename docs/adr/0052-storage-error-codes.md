---
title: "ADR 0052: Storage error codes"
summary: "The tutorial progress store and the history page read log storage-error with the pg code, through one shared helper."
status: "accepted"
component: "sync-server"
version: "0.18.1"
---
# ADR-0052 - Storage error codes

**Feature:** 0000038-storage-error-codes
**Decided by:** agent
**Date:** 2026-12-12T04:01:30Z

## Context

The API catch-all logs `api-error` with no code. It relies on each store to log `storage-error` with the pg code first. The access, agent token, and canvas stores do. The Postgres tutorial progress store (ADR-0045) and the history page read (ADR-0023) do not. Four files also hold their own copy of `errorCode`.

## Decision

- A new `storageError.ts` exports `errorCode`. The access, agent token, and canvas stores use it.
- The Postgres tutorial progress store and history store take `log`.
- A failed progress `get` or `put`, or a failed history `page`, logs `storage-error` with `canvasId` and `code`. The store then throws the same error.
- The history recorder keeps its own `history-write-failed` line and helper. Its helper returns `unknown` for a missing code.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Log the code in the API catch-all | One place | The catch-all can't tell a storage error from a bug | The other stores already log at the source |
| Add a catch to each store and keep the copies | Smaller diff | The two new catches would make six copies of one helper | The shared helper costs one file |
| Make `log` optional | No test change | A store wired without it hides errors again | A required option keeps the wiring honest |

## Consequences

**Positive:**
- Every failed storage query leaves a code in the log.

**Negative:**
- Tests that build these stores must pass a logger.

## Related ADRs

- ADR-0023 - related-to
- ADR-0045 - related-to
