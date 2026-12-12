# Changelog (0000049-event-stream-expiry-test, 12 DEC 2026)

**Feature:** Event stream expiry test
**Version:** 0.24.5 (sync-server 0.18.3, unchanged)
**PR:** [#51](https://github.com/martinmayer-tech/event-storming/pull/51). The north-star skill sets the link in its post-merge commit.

## What changed

- The event stream expiry test waits until 900 ms into a clock second, then signs a 2-second token.
- The test checks that the token has over 900 ms of life before it opens the stream.
- ADR-0065 records the decision.

## Why

A 1-second token held 0 to 1,000 ms of life. Near the end of a second, it expired before the stream opened, and the test failed at random.

## Deviations

- The sync-server version stays at 0.18.3, because no shipped code changes.
- New roadmap row 0000051 covers a chat spec race that one Playwright run hit.

## Validation results

- The clean clone passed 1064 tests and skipped 1. The expiry test passed 10 of 10 runs.
- Playwright failed once in the chat spec, then passed 40 in three reruns.

## Skipped phases

None.
