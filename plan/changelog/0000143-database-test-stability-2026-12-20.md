# Changelog (0000143-database-test-stability, 20 Dec 2026)

**Feature:** Stable database and order tests
**Version:** 0.24.95
**PR:** pending. The north-star skill sets the link in its post-merge commit.

## What changed

- Tests that compare stickies with equal times now compare them by text (ADR-0160).
- The test database reset sends one `drop table` statement.
- Sync-server tests and hooks allow 30 s. Waits that expect an event allow 20 s.
- The forged-update test waits for the stored row before its fixed pause.

## Why

The sync-server suite failed on a busy machine. A failure there did not always mean a real fault.

## Deviations

- Waits that expect an event now share a 20 s limit in `test/limits.ts`. The design named only the Vitest limits. ADR-0160 records the change.

## Validation results

- Clean-clone full suite: 1,330 passed, 0 new failures, 0 inherited.
- A full sync-server run under 40 database pauses of 4.4 s passed 420 tests.

## Skipped phases

None
