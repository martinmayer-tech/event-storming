# Changelog (0000094-memory-invite-order, 13 DEC 2026)

**Feature:** Memory invite order
**Version:** 0.24.49 (sync-server 0.18.20)
**PR:** [#96](https://github.com/martinmayer-tech/event-storming/pull/96). The north-star skill sets the link in its post-merge commit.

## What changed

- The memory access store moves a re-invited email to the end of its invite list. Both stores now list invites by invite time.
- A contract test checks the order on both stores.
- The sync-server contract, the OpenAPI spec, the agent guide, and the living docs state the order. ADR-0110 records it.

## Why

PostgreSQL lists invites by `invited_at`, and a re-invite sets a new time. The memory store kept the first place, so the Share panel showed a different order in memory mode.

## Deviations

- None.

## Validation results

- The clean clone passed 1196 tests and skipped 1. Playwright passed 40.
- A probe on both stores showed different orders on the old code and the same order on the new code.

## Skipped phases

None.
