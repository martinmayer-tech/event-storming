# Changelog (0000020-long-poll-early-wake, 10 DEC 2026)

**Feature:** Long poll waits the full waitMs
**Version:** 0.13.1
**PR:** [#18](https://github.com/martinmayer-tech/event-storming/pull/18)

## What changed

- The `get_changes` long poll stores a `performance.now()` deadline. If its timer fires early, it arms again for the rest.
- An event, access loss, or `close` still ends the wait at once.
- ADR-0030 records the decision.

## Why

A Node timer can fire a fraction of a millisecond early. A quiet 300 ms poll then returned after 299.87 ms, and `changes-tool.test.ts` failed about 1 run in 3.

## Deviations

None.

## Validation results

- 200 quiet 20 ms waits on real timers. None ended early. The shortest took 20.116 ms.
- `changes-tool.test.ts` passed 6 of 6 runs with its 300 ms bound.
- The clean clone with PostgreSQL passed 843 tests and skipped 1.

## Skipped phases

None
