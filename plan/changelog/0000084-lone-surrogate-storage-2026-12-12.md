# Changelog (0000084-lone-surrogate-storage, 12 DEC 2026)

**Feature:** Lone surrogate storage
**Version:** 0.24.39 (sync-server 0.18.14)
**PR:** [#86](https://github.com/martinmayer-tech/event-storming/pull/86). The north-star skill sets the link in its post-merge commit.

## What changed

- Tutorial progress refuses a lone surrogate in any string or key with 400 `invalid-body`.
- Agent token names refuse a lone surrogate with 400 `invalid-body`.
- An emoji, which uses a surrogate pair, still passes both checks.
- The OpenAPI spec, the interface contract, and the agent API guide state the rule. ADR-0100 records it.

## Why

PostgreSQL cannot store a lone surrogate as text. A progress write failed with 22P02 and answered 500. A token name stored as U+FFFD, so the list differed from the issue answer.

## Deviations

- None.

## Validation results

- The clean clone passed 1176 tests and skipped 1. Playwright passed 40.
- A PostgreSQL probe compared the old and new code on both routes.

## Skipped phases

None.
