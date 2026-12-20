---
title: "ADR 0160: Stable database and order tests"
summary: "Tie tests compare by text, the reset is one statement, and sync-server tests allow 30 s."
status: "proposed"
component: "sync-server"
version: "0.1.0"
---
# ADR-0160 - Stable database and order tests

**Feature:** 0000143-database-test-stability
**Decided by:** agent
**Date:** 2026-12-20T04:06:18Z

## Context

Two stickies made in one millisecond sort by random id. Two tests in `phase-notes-api.test.ts` expected creation order. A Docker VM with no free swap paused containers for up to 4.4 s, so database hooks reached the 10 s limit.

## Decision

- The kind filter and export tests compare stickies by text, not by list position.
- `resetDatabase` drops all eight tables in one statement.
- The sync-server Vitest config sets `testTimeout` and `hookTimeout` to 30 s, which allows several pauses.
- Positive waits default to `WAIT_LIMIT_MS`, 20 s, from `test/limits.ts`. Negative waits keep their short limits.
- The forged-update test waits for the stored row before its fixed pause.
- The product sort stays: `createdAt`, then id.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A creation counter in the product sort | Order never ties | A schema change for a test fault | The product never promised order within one millisecond |
| Retry flaky tests | No test change | Hides real faults | The goal is a failure that means a fault |
| A 60 s limit | More margin | A real hang waits a minute | 30 s covers six 4.4 s pauses |

## Consequences

**Positive:**
- A failure on a busy machine points at a real fault.

**Negative:**
- A real hang in a hook takes 30 s to fail.
