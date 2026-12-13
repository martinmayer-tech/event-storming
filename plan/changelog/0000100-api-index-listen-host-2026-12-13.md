# Changelog (0000100-api-index-listen-host, 13 DEC 2026)

**Feature:** API index listen host
**Version:** 0.24.55 (e2e 0.24.3)
**PR:** [#102](https://github.com/martinmayer-tech/event-storming/pull/102). The north-star skill sets the link in its post-merge commit.

## What changed

- The API index states that the sync server listens on `0.0.0.0:1234`.
- A repo guard in `src/e2e/repo/` checks the index against `src/sync-server/src/main.ts`. ADR-0116 records the rule.

## Why

The index said `127.0.0.1:1234`, but the server binds every interface. Compose limits the published port to host loopback.

## Deviations

- None.

## Validation results

- The clean clone passed 1201 tests and skipped 1. Playwright passed 40.
- A started server listened on `0.0.0.0` and answered on a non-loopback address.

## Skipped phases

None.
