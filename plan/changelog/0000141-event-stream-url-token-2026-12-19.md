# Changelog (0000141-event-stream-url-token, 19 Dec 2026)

**Feature:** Event stream token outside the URL
**Version:** 0.24.93
**PR:** [#144](https://github.com/martinmayer-tech/event-storming/pull/144). The north-star skill sets the link in its post-merge commit.

## What changed

- The event stream ignores a token in the URL and answers 401 (ADR-0157). A client that used `?token=` must change.
- A browser client passes its token as the WebSocket subprotocol `bearer.{token}`, beside `event-storming.v1`.
- Clients that send the `Authorization` header need no change.

## Why

Proxies often log URLs, so a token in the URL could give a log reader access to the canvas.

## Deviations

None.

## Validation results

- Clean-clone full suite: 1,322 passed, 0 new failures, 1 inherited.
- Chromium opened the stream with a subprotocol token and got the snapshot. The server refused the same token in the URL.

## Skipped phases

None
