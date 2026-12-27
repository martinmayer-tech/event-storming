# Changelog (0000162-right-drag-pan-and-aggregate, 27 Dec 2026)

**Feature:** Right-drag pan and aggregate octagon
**Version:** 0.29.0
**PR:** [#179](https://github.com/martinmayer-tech/event-storming/pull/179)

## What changed

- A drag with the right or middle mouse button pans the board. It works anywhere, over a sticky too, for editors and viewers.
- The browser menu no longer opens on the board canvas. A middle-button press starts no autoscroll.
- The aggregate draws as an octagon. It keeps its 220 by 160 box and cuts each corner by 28 px at 45 degrees.
- The aggregate fill is now teal `#2ec4b6`, so it no longer looks like the yellow actor.

## Why

The human asked to move around the board as in Miro. The aggregate and the actor looked alike (ADR-0177).

## Deviations

The human widened the run twice during the build. The octagon cut went from 20 px to a regular octagon, then to 28 px on the old box.

## Validation results

- canvas-web: 464 passed. e2e vitest: 153 passed.

## Skipped phases

None
