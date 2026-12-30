---
title: "ADR 0054: Chat store pruning"
summary: "The chat store sweeps expired canvases at most once a minute, shares the ADR-0049 limiter, and keeps a sequence floor."
status: "superseded"
component: "sync-server"
version: "0.18.2"
---
# ADR-0054 - Chat store pruning

**Feature:** 0000040-chat-store-pruning
**Decided by:** agent
**Date:** 2026-12-12T04:33:04Z
**Status note:** ADR-0213 supersedes this decision. The proximity service keeps chat, and the sync server keeps only the numbers of its message ids.

## Context

The chat store keeps one entry per canvas in memory (ADR-0035). It never deletes an entry. Each entry also holds send times per actor, and the store never deletes those either. ADR-0049 added `createRateLimiter`, which drops idle keys. A reader's cursor is the canvas `lastSeq`, and the browser drops a message whose `seq` it already shows.

## Decision

- The send limit uses `createRateLimiter`, keyed by canvas and actor.
- At most once a minute, an `add` or a `list` sweeps every canvas. The sweep prunes messages past 24 h and drops a canvas with none left.
- A sequence floor keeps the highest `lastSeq` of any dropped canvas. A new entry starts at the floor, so its first `seq` sits above any cursor a reader holds.
- `list` on a canvas with no entry answers the floor as its cursor. A cursor never goes back after a drop.
- No timer runs. An idle server keeps what it holds until the next call.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A `setInterval` sweep | Clears an idle server | A timer to start and stop with the server | An idle server does not grow |
| Restart `seq` at 0 after a drop | No floor | A browser that still shows `seq` 1 drops the new message | Cursors must keep working |
| Keep `lastSeq` per canvas after a drop | Exact per-canvas numbers | One map entry per canvas forever | It keeps the leak it fixes |

## Consequences

**Positive:**
- Chat memory returns to zero at the first sweep after the last message expires.

**Negative:**
- `seq` can jump on a canvas after a drop.

## Related ADRs

- ADR-0035 - related-to
- ADR-0049 - related-to
