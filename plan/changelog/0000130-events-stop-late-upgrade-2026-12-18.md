# Changelog (0000130-events-stop-late-upgrade, 18 DEC 2026)

**Feature:** Events stop with a late upgrade
**Version:** 0.24.82
**PR:** [#131](https://github.com/martinmayer-tech/event-storming/pull/131). The north-star skill sets the link in its post-merge commit.

## What changed

- The event stream route destroys a socket whose admission resolves after `stop()` starts (ADR-0145).
- `src/sync-server/test/events-stop.test.ts` covers the race.

## Why

The ninth-goal code review found that such a stream stayed open, so `stop()` never resolved and a graceful shutdown hung.

## Deviations

None.

## Validation results

- Clean-clone full suite: 1,184 passed, 0 failed.
- The review probe now prints `resolved`.

## Skipped phases

None
