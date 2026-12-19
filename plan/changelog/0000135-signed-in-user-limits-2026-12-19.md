# Changelog (0000135-signed-in-user-limits, 19 Dec 2026)

**Feature:** Size and rate limits for signed-in users
**Version:** 0.24.87
**PR:** [#138](https://github.com/martinmayer-tech/event-storming/pull/138). The north-star skill sets the link in its post-merge commit.

## What changed

- A canvas holds at most 20,000 stickies (ADR-0151). REST answers 409 `canvas-full`, and the page says that the canvas is full.
- One person owns at most 500 canvases. The server refuses the next claim with `canvas-limit`.
- One caller may make 300 REST calls in 10 s, and 100 of them may write. The next one gets 429 `rate-limited`.

## Why

One signed-in person could slow the server for everyone with large canvases, many canvases, or many REST calls.

## Deviations

The history paging test wrote 120 stickies at once as one agent. Two agents now share those writes, because one caller may write 100 times in 10 s.

## Validation results

- Clean-clone full suite: 1,287 passed, 0 new failures, 0 inherited.
- REST calls on running servers. `main` took 20,001 stickies and 400 calls in a row. The branch refused the import with 409 and 103 calls with 429.

## Skipped phases

None
