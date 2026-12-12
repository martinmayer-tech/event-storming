# Changelog (0000038-storage-error-codes, 12 DEC 2026)

**Feature:** Storage error codes for progress and history
**Version:** 0.24.0 (sync-server 0.18.1)
**PR:** [#40](https://github.com/martinmayer-tech/event-storming/pull/40). The north-star skill sets the link in its post-merge commit.

## What changed

- A failed query in the Postgres tutorial progress store now logs `storage-error` with the canvas id and the pg code. The route still answers 500.
- A failed history page read logs the same line.
- One shared `errorCode` helper in `storageError.ts` replaces three copies in the access, agent token, and canvas stores.
- ADR-0052 records the decision.

## Why

A failed progress or history query left only `api-error` in the log, with no code. An operator could not tell a lost database from a missing table.

## Deviations

- None.

## Validation results

- The clean clone passed 1035 tests and skipped 1. Playwright passed 40.
- With the tables renamed, each of the three routes logged `storage-error` with code `42P01`, and no line held a subject or a secret.

## Skipped phases

None.
