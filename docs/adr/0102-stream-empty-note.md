---
title: "ADR 0102: Stream empty note"
summary: "The event stream drops an empty note from an added sticky, as the sticky routes do."
status: "accepted"
component: "sync-server"
version: "0.18.15"
---
# ADR-0102 - Stream empty note

**Feature:** 0000086-stream-empty-note
**Decided by:** agent
**Date:** 2026-12-12T21:57:48Z

## Context

The `Sticky` schema holds `note` only when the note is not empty (ADR-0024). The board-model read drops an empty note, so `GET /stickies` and export omit it. The event stream copied the sticky map as it stood. A Yjs writer that stored `note: ""` made `sticky.added` carry it.

## Decision

- The event stream `readSticky` drops an empty or non-string note, as board-model does.
- A cleared note in `sticky.updated` still reads as `""`.
- The Yjs update check still accepts an empty note.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Export board-model `readSticky` | One copy | Changes the board-model API for one caller | Wider than the defect |
| Refuse `note: ""` in the update check | Clean data | Closes older writers that send one | Breaks working clients |

## Consequences

- Every read path gives the same sticky shape.
- sync-server moves to 0.18.15.

## Related ADRs

- ADR-0021 - related-to
- ADR-0024 - related-to
