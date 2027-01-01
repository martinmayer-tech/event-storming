---
title: "ADR 0236: Two-finger pan and pinch zoom"
summary: "Two touch pointers pan the board by their midpoint and zoom about it. The second finger cancels what the first started, and the gesture lasts until every finger lifts."
status: "proposed"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0236 - Two-finger pan and pinch zoom

**Feature:** 0000230-touch-pan
**Component:** canvas-web
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-01T14:48:00Z

## Context

On the live server at 0.63.0 the human said, on 2027-01-01:

```text
2 finger drag on mobile doesn't move around the board
```

The board sets `touch-action: none`, so the browser neither scrolls nor zooms it. The scene treats each touch pointer as a left mouse button. One finger draws a marquee for an editor and pans for a viewer (ADR-0189). A second finger starts a second marquee or a second pan. A finger on a sticky starts a drag, and the sticky stops the event before the stage sees it. The wheel and the drag pan defer the cull to the next frame (ADR-0186).

## Options for where the gesture listens

1. **The PixiJS stage.** A sticky stops its own press, so the stage never sees a finger that lands on a sticky.
2. **Each PixiJS handler.** Every press on a sticky, frame, lane, and the stage would need its own check.
3. **A window listener in the capture phase.** It sees each touch pointer before PixiJS, wherever the finger lands. The PixiJS handlers then only check whether a gesture runs.

## Options for the first finger

1. **Let its marquee or drag run on.** Two actions would run at once.
2. **Wait before a marquee or drag starts.** Every one-finger action would lag, and a lone finger would act unlike today.
3. **Cancel it when the second finger lands.** A marquee selects nothing. A drag puts its items back, writes nothing, and ends its hold. The selection returns to what it was before the first finger.

## Options for a lifted finger

1. **The last finger pans on.** The view would follow one finger after a pinch, which a person rarely means.
2. **The gesture lasts until every finger lifts.** With one finger left the view holds still, so it never jumps. A new second finger starts a new step from where both fingers are.

## Decision

The agent chose these options:

- The listener: option 3.
- The first finger: option 3.
- A lifted finger: option 2.

The details:

- A pure module, `touchGesture.ts`, tracks touch pointers by id. It pairs the first two and gives each move as a step. A step holds the midpoint's move, the new midpoint, and the zoom factor. The factor is the new distance over the old one.
- The scene applies a step as `zoomAt(panBy(view, dx, dy), midpoint, factor)` through `setView` with `defer`. The zoom keeps `MIN_SCALE` and `MAX_SCALE`.
- A `pointercancel` counts as a lift.
- Mouse, pen, wheel, trackpad pinch, and keyboard input take the same paths as before.

## Consequences

- A person on a phone or tablet pans and zooms with two fingers.
- The cull, grid, and labels run once per frame during a pinch, as for the wheel, so the performance gate holds.
- Restoring the selection can announce the count again, as a marquee does.
