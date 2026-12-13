# Changelog (0000105-sync-server-port-check, 13 DEC 2026)

**Feature:** Sync server port check
**Version:** 0.24.60 (sync-server 0.18.23)
**PR:** [#107](https://github.com/martinmayer-tech/event-storming/pull/107). The north-star skill sets the link in its post-merge commit.

## What changed

- `main.ts` accepts `PORT` only as an integer from 0 to 65535. Otherwise it writes `port-config-invalid` and exits 1.
- `createSyncServer` rejects when the port cannot open. `main.ts` writes `listen-failed` with the error code.
- The sync-server contract lists both lines. ADR-0121 records the rule.

## Why

A bad `PORT` reported `storage-unavailable`, though the store worked. A busy port crashed with a 20-line stack instead of one JSON line.

## Deviations

- The first fix quoted the `PORT` default, which broke the API index host guard. The default stays unquoted.

## Validation results

- The clean clone passed 1208 tests and skipped 1. Playwright passed 40.
- A probe showed one JSON line for each bad port and for a busy port.

## Skipped phases

None.
