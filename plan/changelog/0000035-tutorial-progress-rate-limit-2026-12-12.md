# Changelog (0000035-tutorial-progress-rate-limit, 12 DEC 2026)

**Feature:** Tutorial progress rate limit
**Version:** 0.24.0 (sync-server 0.18.0, canvas-web 0.23.1)
**PR:** [#37](https://github.com/martinmayer-tech/event-storming/pull/37). The north-star skill sets the link in its post-merge commit.

## What changed

- `PUT /tutorial-progress` allows 20 writes per person and canvas in any 10 s. The next call answers 429 `rate-limited` and stores nothing.
- A small sliding-window limiter, `src/sync-server/src/rateLimit.ts`, holds the counts in memory.
- The OpenAPI spec lists the 429 on the PUT, and its version moves to 0.18.0.
- After a 429 the browser waits 10 s, then sends the latest progress record.
- ADR-0049 records the decision.

## Why

Any member, viewers included, could write 256 KiB records to PostgreSQL with no limit. The fifth goal report listed it as an open item.

## Deviations

- The design gained a scratch path, `src/e2e/tests-verify/`, for the P3 browser check. The run deleted it before ship.
- The canvas-web coverage table was stale by 63 tests. It now lists 297 tests.

## Validation results

- The clean clone passed 1021 tests and skipped 1. Playwright passed 40.
- A live server answered the 21st PUT with 429, and a later window with 204.
- In Chromium a refused save went again after 10,029 ms with the latest step.

## Skipped phases

None.
