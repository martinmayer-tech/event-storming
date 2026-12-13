# Changelog (0000103-progress-body-limit-doc, 13 DEC 2026)

**Feature:** Progress body limit doc
**Version:** 0.24.58 (e2e 0.24.6)
**PR:** [#105](https://github.com/martinmayer-tech/event-storming/pull/105). The north-star skill sets the link in its post-merge commit.

## What changed

- The agent guide states the 262,144-byte tutorial progress cap in its limits table and its `body-too-large` row.
- The OpenAPI intro states the same cap.
- The agent doc guard checks both docs against `src/sync-server/src/tutorialProgress.ts`. ADR-0119 records the rule.

## Why

Both docs listed 4,096 bytes for every other body. The progress route takes up to 256 KiB (ADR-0045).

## Deviations

None.

## Validation results

- The clean clone passed 1204 tests and skipped 1. Playwright passed 40.
- A probe showed 262,108 bytes accepted and 263,108 bytes refused with `body-too-large`.

## Skipped phases

None.
