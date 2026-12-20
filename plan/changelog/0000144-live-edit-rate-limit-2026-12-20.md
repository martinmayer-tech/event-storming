# Changelog (0000144-live-edit-rate-limit, 20 Dec 2026)

**Feature:** Limit on live edits
**Version:** 0.24.96
**PR:** [#150](https://github.com/martinmayer-tech/event-storming/pull/150). The north-star skill sets the link in its post-merge commit.

## What changed

- Each person or agent may send 200 live messages and 4 MiB a second, with room for bursts (ADR-0161).
- The server slows a faster sender and drops nothing. Other people stay fast.
- The edits that still wait when a member loses access never land.

## Why

REST calls had a limit, and live edits had none. One editor could keep the server busy for everyone.

## Deviations

None.

## Validation results

- Clean-clone full suite: 1,339 passed, 0 new failures, 0 inherited.
- Real Hocuspocus clients flooded a running server. The load test of 50 people and 10 agents passed with every copy equal.

## Skipped phases

None
