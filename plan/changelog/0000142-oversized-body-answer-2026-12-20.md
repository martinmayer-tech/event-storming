# Changelog (0000142-oversized-body-answer, 20 Dec 2026)

**Feature:** Answer to an oversized upload
**Version:** 0.24.94
**PR:** [#148](https://github.com/martinmayer-tech/event-storming/pull/148). The north-star skill sets the link in its post-merge commit.

## What changed

- A client that uploads too much now reads the 400 `body-too-large` answer on every platform (ADR-0159).
- The server sends the answer at once, then drops at most 32 MiB of the upload for at most 5 s.
- A chunked upload over the cap gets the same answer. It used to lose its connection.

## Why

The server closed the connection with unread data, so a client could see a write error in place of the reason. The import test failed on macOS for the same cause.

## Deviations

None.

## Validation results

- Clean-clone full suite: 1,329 passed, 0 new failures, 0 inherited.
- A Node client wrote whole bodies of 6 MiB to a running server and read the 400 answer each time. The same client got `EPIPE` before the fix.

## Skipped phases

None
