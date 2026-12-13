# Changelog (0000112-health-other-methods, 13 DEC 2026)

**Feature:** Health other methods
**Version:** 0.24.67 (sync-server 0.18.25)
**PR:** [#114](https://github.com/martinmayer-tech/event-storming/pull/114). The north-star skill sets the link in its post-merge commit.

## What changed

- The health handler answers any method on `/health` other than GET with 404 `{"error":"not-found"}` as JSON. ADR-0128 records the choice.
- The sync-server contract and the API index state the answer.

## Why

The OpenAPI spec states that a known path called with another method returns 404 `not-found`. Other methods on `/health` reached the Hocuspocus default and got 200 `text/plain`.

## Deviations

- The decisions index reached 805 words. Five older index titles are shorter now.

## Validation results

- The clean clone passed 1224 tests and skipped 1. Playwright passed 40.
- A real-server probe showed 404 JSON for each other method and 200 for GET.

## Skipped phases

None.
