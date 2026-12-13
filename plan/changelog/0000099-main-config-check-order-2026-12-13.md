# Changelog (0000099-main-config-check-order, 13 DEC 2026)

**Feature:** Main config check order
**Version:** 0.24.54 (sync-server 0.18.22)
**PR:** [#101](https://github.com/martinmayer-tech/event-storming/pull/101). The north-star skill sets the link in its post-merge commit.

## What changed

- `src/main.ts` checks `DATABASE_URL` before the TURN settings.
- The start-up order now matches the sync-server contract. ADR-0115 records the rule.

## Why

With no `DATABASE_URL` and a bad `TURN_URLS`, the server reported the TURN fault first. The contract names the storage fault first.

## Deviations

- None.

## Validation results

- The clean clone passed 1200 tests and skipped 1. Playwright passed 40.
- A start probe showed `turn-config-invalid` on the old code and `storage-unavailable` on the new code.

## Skipped phases

None.
