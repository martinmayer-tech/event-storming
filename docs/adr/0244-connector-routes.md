---
title: "ADR 0244: One route function for straight, elbow, and curved connectors"
summary: "board-model works out each route from the end boxes and the boxes near them. Elbows run A* on a grid of nearby item edges with a cost per bend. The page and the board image share the function, and no route is stored."
status: "accepted"
component: "board-model"
version: "0.1.0"
---
# ADR-0244 - One route function for straight, elbow, and curved connectors

**Feature:** 0000238-connector-routing
**Component:** board-model
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T08:26:05Z

## Context

Row 0000238 asks for an elbow connector that finds a path around the items between its ends, and finds it again when an item moves. The page draws connectors with PixiJS, and the board image draws them as SVG (ADR-0203). Both share `connectorPath` today.

## Options for where the route lives

1. **Store the route points on the connector.** Every move of any item would write to each connector near it, and two clients could store different routes.
2. **Work the route out on each reader.** Each page and the image derive the same route from the same boxes. Nothing writes on a move.

## Options for the elbow router

1. **A fixed three-segment elbow.** It crosses any item in its way.
2. **A* on a sparse orthogonal grid.** The grid lines run along the edges of the nearby items, grown by a margin. The cost adds a penalty for each bend, so the path stays short and plain.
3. **A library router such as libavoid.** It would add a WebAssembly dependency to the page and the server.

## Decision

The agent chose option 2 for where the route lives and option 2 for the router.

- `connectorRoute(from, to, look, obstacles)` in `board-model/src/connectorRoute.ts` returns the points, whether they form a curve, the label point, and each arrowhead.
- A straight route runs from edge to edge between the two centres, as before.
- A curved route is one cubic Bezier curve. It leaves and enters each box at the side facing the other box.
- An elbow route leaves from the middle of one side of the start box and enters the middle of one side of the end box. A* searches from all four sides to all four sides.
- The grid takes the edges of each obstacle grown by 16 pixels, plus the side ports. An obstacle is any sticky or item, other than the two ends, that meets the corridor around the two ends grown by 200 pixels. The nearest 60 count.
- Strokes don't count as obstacles, since pen marks lie over other things.
- Each bend costs 40 pixels of length. When no path exists, the route falls back to a plain three-segment elbow.
- The page routes an elbow again when an end moves, or when a moving sticky or item meets its corridor.

## Consequences

- Two pages draw the same route from the same board, with no write on a move.
- The board image matches the page.
- Each drag frame costs one route per elbow near the moving box.
- A very crowded corridor may still give a route that crosses an item past the nearest 60.
