---
title: "ADR 0080: Sticky coordinate range"
summary: "New and moved stickies keep x and y within 1e8, so the view can centre every sticky at any scale."
status: "accepted"
component: "board-model"
version: "0.16.2"
---
# ADR-0080 - Sticky coordinate range

**Feature:** 0000064-far-sticky-centre
**Decided by:** agent
**Date:** 2026-12-12T15:24:31Z

## Context

The view clamps each pan offset to 1e9 screen pixels (0000003). At scale 4 it can centre a point up to about 2.5e8 away. Every sticky input path took any finite coordinate. So the Pain points panel could not centre a far hotspot, and the page gave no sign of the failure.

## Decision

- board-model exports `MAX_COORDINATE`, 1e8. At the largest scale, that stays inside the pan reach with room for the screen.
- `addSticky`, `updateSticky`, the REST body parsers, and `parseCanvasJson` refuse a coordinate past it.
- The stored-document check still accepts any finite value. A canvas that already holds a far sticky keeps syncing, and an edit that keeps its coordinates still passes.
- The page clamps a drag or Move-mode nudge into the range. The edit form turns **Save** off for a far X or Y.
- The MCP schema states the range.
- This bounds inputs only, with no change to stored data.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Drop the offset clamp | No input change | Far offsets lose float precision, so the scene draws in the wrong place | Moves the failure from reach to drawing |
| Lower the scale to fit a far sticky | No input change | Past 1e10 even the smallest scale cannot reach | Leaves the gap open |
| Bound the stored-document check too | One rule everywhere | Refuses edits to a far sticky a canvas already holds | Breaks older canvases |

## Consequences

- Every new or moved sticky stays within reach.
- A far coordinate fails with the existing errors: RangeError, 400 `invalid-sticky`, or `invalid-canvas-file`.
- board-model moves to 0.16.2, sync-server to 0.18.5, agent-mcp to 0.16.5, and canvas-web to 0.24.19.

## Related ADRs

- ADR-0012 - related-to
- ADR-0024 - related-to
- ADR-0025 - related-to
