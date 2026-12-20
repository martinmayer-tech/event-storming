# Changelog (0000143-database-test-stability, 20 Dec 2026)

**Feature:** Stable database and order tests
**Version:** 0.24.95
**PR:** [#149](https://github.com/martinmayer-tech/event-storming/pull/149). The north-star skill sets the link in its post-merge commit.

## What changed

- Stickies that one program adds in the same millisecond keep the order in which it added them (ADR-0160).
- The database tests wait through a paused database. Each wait has 60 s, and each test 120 s.

## Why

Seven tests failed by chance when two stickies shared a creation time. Others failed when the Docker VM paused the test database.

## Deviations

The waits are twice as long as first planned, because the VM once stalled for more than 30 s.

## Validation results

- Clean-clone full suite: 1,331 passed, 0 new failures, 0 inherited.
- Three full suites ran in a row on the same busy machine, with no failure. The REST order test passed under a fixed clock.

## Skipped phases

None
