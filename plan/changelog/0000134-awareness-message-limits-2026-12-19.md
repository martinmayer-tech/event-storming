# Changelog (0000134-awareness-message-limits, 19 Dec 2026)

**Feature:** Awareness message limits
**Version:** 0.24.86
**PR:** [#137](https://github.com/martinmayer-tech/event-storming/pull/137). The north-star skill sets the link in its post-merge commit.

## What changed

- The server relays the `heartbeat` number of each awareness state and drops every other field (ADR-0150).
- A connection cannot set or remove the state of another person.
- Each connection may send 20 awareness updates in 10 s.

## Why

Any member could make the server store and relay large or forged awareness state to every connection on a canvas.

## Deviations

None.

## Validation results

- Clean-clone full suite: 1,269 passed, 0 new failures, 1 inherited.
- two clients on running servers. `main` relayed a 200,000-character field, and the branch relayed the heartbeat alone.

## Skipped phases

None
