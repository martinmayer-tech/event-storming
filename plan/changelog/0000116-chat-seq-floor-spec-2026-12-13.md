# Changelog (0000116-chat-seq-floor-spec, 13 DEC 2026)

**Feature:** Chat seq floor spec
**Version:** 0.24.71 (sync-server 0.18.27)
**PR:** [#118](https://github.com/martinmayer-tech/event-storming/pull/118). The north-star skill sets the link in its post-merge commit.

## What changed

- The OpenAPI `ChatMessage.seq` and `ChatPage.cursor` descriptions state the ADR-0054 sequence floor. ADR-0132 records the choice.
- A chat store test reads both descriptions and runs the floor case.
- The contract, the agent API guide, and the living docs cite the change.

## Why

The spec stated that `seq` starts at 1 and that an empty canvas answers cursor 0. After a sweep drops a canvas, the server answers the floor for both.

## Deviations

- None.

## Validation results

- The clean clone passed 1235 tests and skipped 1. Playwright passed 40.
- A store probe showed cursor 5 and first `seq` 6 on an unused canvas.

## Skipped phases

None.
