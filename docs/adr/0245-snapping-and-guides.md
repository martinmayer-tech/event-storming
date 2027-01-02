---
title: "ADR 0245: Snapping to edges, centres, and the grid, with guide lines"
summary: "A drag of stickies or items snaps the moving box to the edges and centres of nearby stickies and items within 6 screen pixels and draws a guide. Grid snapping is a toggle. Alt turns snapping off for one drag."
status: "proposed"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0245 - Snapping to edges, centres, and the grid, with guide lines

**Feature:** 0000239-snapping-and-guides
**Component:** canvas-web
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T08:26:05Z

## Context

Row 0000239 asks that a dragged item snaps to the grid and to the items near it. Guide lines show each match. Sticky drags run through `dragHandler.ts`. Item drags run through the item controller of ADR-0242. The board draws a 24 pixel dot grid.

## Options for grid snapping

1. **Always snap to the grid.** Every drag would land on a 24 pixel step, and no object match could win inside a step.
2. **Snap to objects always, and to the grid when a toggle is on.** FigJam snaps to objects by default. Miro puts grid snapping behind a setting.

## Options for turning snapping off

1. **A held key for one drag.** Alt, or Option on a Mac, as in Figma.
2. **A setting only.** A quick free placement would take two clicks.

## Decision

The agent chose option 2 for the grid and option 1 for turning it off, with the grid toggle as a setting.

- The moving box is the bounding box of everything in the drag.
- Its left, centre, and right snap to the left, centre, or right of any other sticky or item that shows, within 6 screen pixels. Its top, middle, and bottom snap the same way. Each axis snaps on its own to the nearest match.
- A match draws a guide line through the matched edge, from the moving box to the farthest matched box. The guide is 1 screen pixel wide, in pink, above the items. It goes when the drag ends.
- With **Snap to grid** on, an axis with no object match snaps the box corner to the nearest 24 pixel grid line. The tool rail holds the toggle, and the page keeps it per browser.
- Holding Alt or Option during a drag turns all snapping off for that drag.
- The snap runs in a pure function in `canvas-web/src/snapping.ts`. The sticky drag and the item drag both call it.
- Agents place items at exact points, so snapping is a page feature. Agents line items up with the layout tool of ADR-0246.

## Consequences

- Diagrams line up as people drag, with no nudging.
- A drag near another box lands on its edge even when the person meant a point beside it. Alt skips the snap.
- Each drag frame compares the moving box with the boxes that show, a cost that grows with the view, not the board.
