---
title: "ADR 0083: Move target per axis"
summary: "A nudge or drag clamps each axis on its own, never against the move, and announces the written position."
status: "accepted"
component: "canvas-web"
version: "0.24.22"
---
# ADR-0083 - Move target per axis

**Feature:** 0000067-nudge-clamped-position
**Decided by:** agent
**Date:** 2026-12-12T16:25:24Z

## Context

ADR-0080 clamps each drag and nudge into the coordinate range. The page clamped both axes and announced the unclamped position. At the edge, the live region named a place the sticky never reached. An older far sticky jumped against the key, and a far value on the other axis snapped to the edge.

## Decision

- The page works out the move target per axis.
- An axis the move leaves alone keeps its value, even past the range.
- An axis whose clamp would go against the move keeps its value.
- `handleMove` writes only the axes that change and returns the written position. The nudge live region reads that position.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Announce the clamped position only | Smallest change | Far stickies still jump against the key | Leaves the jump |
| Let a far axis take small steps | Smooth moves | `updateSticky` refuses any write past the range | Needs a looser model rule |
| Refuse moves of far stickies | No jump | Keyboard users cannot bring them back | Blocks recovery |

## Consequences

- The live region reads the written position.
- A far sticky moves only toward the range, and only on the axis the move changes.
- canvas-web moves to 0.24.22.

## Related ADRs

- ADR-0025 - related-to
- ADR-0080 - related-to
