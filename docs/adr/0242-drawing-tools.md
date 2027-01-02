---
title: "ADR 0242: Pen, highlighter, and eraser through a capture listener"
summary: "Draw tools and item presses run through a window capture listener with the board model's own hit test. Strokes store simplified points. The eraser deletes whole strokes. A second finger ends a stroke and pans."
status: "proposed"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0242 - Pen, highlighter, and eraser through a capture listener

**Feature:** 0000235-pen-highlighter-eraser
**Component:** canvas-web
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T07:03:53Z

## Context

Row 0000235 asks for a pen, a highlighter, and an eraser that work with a finger, a mouse, or a stylus. Two fingers must still pan and zoom, as ADR-0236 built with a window capture listener. Stickies take their presses through PixiJS events, and the stage pans and draws the marquee.

## Options for pointer handling

1. **PixiJS events on each item.** A stroke's hit area would follow its line, and each item would join the sticky press paths.
2. **A window capture listener with its own hit test.** It sees each pointer before PixiJS, as the touch listener does. It handles a press that lands on an item or any press while a draw tool is on, and passes the rest on.

## Options for the eraser

1. **Erase whole strokes.** One touch deletes the stroke, as FigJam does.
2. **Split strokes at the eraser.** It writes many small strokes and costs more on a large board.

## Decision

- The page chose a capture listener (option 2) and whole-stroke erase (option 1).
- While a draw tool is on, one pointer draws. The listener stops the press before PixiJS sees it.
- A second finger ends the stroke in progress and writes nothing. The two fingers then pan and zoom as ADR-0236 built.
- A stroke keeps its points on the page while the pointer moves. On lift, the page simplifies the points with a 0.75 pixel tolerance, rounds them to one decimal, and writes one item.
- The pen draws 3 pixels wide and opaque. The highlighter draws 16 pixels wide at 35% alpha.
- Every item draws in `z` order, strokes included. A new highlighter stroke lies above older pen strokes, as a real highlighter does.
- The eraser deletes each unlocked stroke its path touches, as one undo step for the whole drag.
- `itemAt` and `strokesNear` in the board model give the hit test, with a tolerance of 8 screen pixels.
- With the Select tool, a press on an item selects it and a drag moves it. A press elsewhere passes on to the sticky and stage paths.

## Consequences

- Drawing works with a mouse, a pen, and one finger, and two fingers still pan.
- The sticky press paths stay as they are.
- The listener keeps its own hit test, so items don't take the PixiJS hover cursor.
- A long stroke costs one write at the end, not one per move.
