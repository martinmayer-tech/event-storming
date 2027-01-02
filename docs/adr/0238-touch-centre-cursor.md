---
title: "ADR 0238: A touch device shares the centre of its view"
summary: "A touch-only device shares the board point at the centre of its visible canvas as its cursor. A touch pointer never moves or clears the cursor on any device."
status: "proposed"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0238 - A touch device shares the centre of its view

**Feature:** 0000231-touch-cursor-centre
**Component:** canvas-web
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T06:25:38Z

## Context

The human tested the live server at 0.64.0 on a phone on 2027-01-02:

```text
mouse pointer position doesn't work on mobile. Instead it should track as middle of the viewable screen on that device.
```

Each pointer move on the board goes out as the cursor (ADR-0209). A finger moves the pointer only while it is down, and a lifted finger fires `pointerleave`, which hides the cursor. So the cursor jumps with each gesture, then hides.

## Options for which devices share the centre

1. **Every device with a touch screen.** A laptop with a touch screen and a mouse would lose its mouse cursor.
2. **The device of the latest pointer.** A cursor would switch between the mouse and the centre as a person mixes input.
3. **A touch-only device.** The page reads `(any-pointer: fine)` and `(pointer: coarse)`. Only a device with no fine pointer shares the centre.

## Options for the touch pointer itself

1. **Let touches move the cursor on a hybrid device.** The cursor would jump there too.
2. **Ignore touch pointers for the cursor on every device.** A mouse or pen still moves it.

## Options for the visible area

1. **The canvas rectangle.** The on-screen keyboard covers the lower part, so the centre would sit under it.
2. **The canvas rectangle cut by `window.visualViewport`.** The keyboard counts, and a browser without the visual viewport falls back to the canvas.
3. **Also cut out the side panels.** On a phone a panel covers nearly the whole width, so the centre would sit in a thin strip.

## Decision

The agent chose these options:

- The devices: option 3.
- The touch pointer: option 2.
- The visible area: option 2.

The page sends the centre when the scene starts, after each view change, and on each visual viewport resize. It goes through `session.setCursor`, which rounds, drops a repeat, and paces the update.

## Consequences

- Others see a phone user's cursor at the middle of their view, and it moves only as the view moves.
- A phone's cursor never hides for idle input. The cursor layer still hides any cursor that has not moved for 5 seconds (ADR-0209).
- A laptop with a touch screen keeps its mouse cursor.
