---
title: "ADR 0247: A cached minimap and zoom to fit over every board kind"
summary: "Zoom to fit takes stickies, items, and frames, with Shift+1 and Shift+2. A 2D canvas minimap caches the board picture and draws the view box on top. Agents fit a picture to chosen items."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0247 - A cached minimap and zoom to fit over every board kind

**Feature:** 0000241-minimap-and-zoom-to-fit
**Component:** canvas-web
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T09:43:41Z

## Context

Row 0000241 asks for a minimap that shows the whole board and the view, with a jump on a click. It also asks for zoom to fit the whole board or the selection. The Fit button of ADR-0183 takes the stickies only. The scene draws with PixiJS and culls what lies off screen (ADR-0186).

## Options for the minimap

1. **A second PixiJS view of the scene.** It would draw every node twice and undo the culling gains of ADR-0186.
2. **A 2D canvas with a cached picture.** A small canvas draws one box per sticky, item, and frame into a cache when the board changes, at most four times a second. A pan draws the cache and the view box.
3. **DOM boxes.** Twenty thousand elements would stall the page.

## Decision

The agent chose option 2.

- The minimap sits above the zoom control, 200 by 140 pixels, with the board box fitted inside and a margin.
- A press or drag centres the view on the board point under the pointer, at the current zoom.
- **Minimap** in the zoom control shows or hides it. The page keeps the choice per browser. Below 640 pixels it starts hidden, as 0000267 asks for room on a phone.
- Zoom to fit takes the union of the sticky, item, and frame boxes. Lanes reach across the board, so they stay out. The button reads **Zoom to fit**.
- Shift+1 fits the board and Shift+2 fits the selection, as in Figma and Miro. The keys read the physical key, so any keyboard layout works.
- The board image takes item ids in its `stickies` area, so an agent gets a picture fitted to any selection.

## Consequences

- A pan costs one image copy and one rectangle, whatever the board size.
- The minimap shows boxes, not text, so it gives the shape of the board only.
- The minimap lags a remote change by up to 250 milliseconds.
