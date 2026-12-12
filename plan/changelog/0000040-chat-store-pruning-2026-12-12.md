# Changelog (0000040-chat-store-pruning, 12 DEC 2026)

**Feature:** Chat store pruning
**Version:** 0.24.0 (sync-server 0.18.2)
**PR:** [#42](https://github.com/martinmayer-tech/event-storming/pull/42). The north-star skill sets the link in its post-merge commit.

## What changed

- At most once a minute, a chat send or read sweeps every canvas. A canvas whose messages have all expired leaves memory.
- The send limit now uses the shared rate limiter of ADR-0049, which drops idle senders.
- A sequence floor keeps reader cursors valid after a drop. A cursor never goes back.
- ADR-0054 records the decision. ADR-0055 raises the decisions index word limit from 400 to 800.

## Why

The in-memory chat store never dropped a canvas or a sender, so a long-running server grew with every canvas that ever chatted.

## Deviations

- The decisions index passed its 400-word limit. ADR-0055 raises it, and the design and execution plan record the change.

## Validation results

- The clean clone passed 1043 tests and skipped 1. Playwright passed 40.
- 20,000 canvases took about 9.3 MiB. One sweep after 24 h dropped them all in 10.3 ms.

## Skipped phases

None.
