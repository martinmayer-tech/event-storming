---
title: "ADR 0246: Align, distribute, and tidy a selection in one step"
summary: "Nine layout actions share one pure function in board-model. The selection bar and the item toolbar offer them, and a REST route and an MCP tool apply them to any stickies and items in one transaction."
status: "proposed"
component: "board-model"
version: "0.1.0"
---
# ADR-0246 - Align, distribute, and tidy a selection in one step

**Feature:** 0000240-align-distribute-tidy
**Component:** board-model
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T08:26:05Z

## Context

Row 0000240 asks that a person aligns a selection to an edge or a centre. They also spread it evenly or tidy it into a grid. Tidy up of ADR-0197 lays out a whole EventStorming board. Stickies and items keep separate selections on the page (ADR-0242).

## Options for the layout code

1. **Page code only.** Agents would compute each place themselves and write one update per item.
2. **A pure function in board-model, applied by the page and by a server route.** People and agents get the same result, and an agent's layout is one transaction.

## Options for tidy

1. **A grid of equal cells.** Columns are the rounded-up square root of the count. Each cell takes the widest and tallest box.
2. **A packed flow of rows.** It packs tighter but moves boxes of mixed size less predictably.

## Decision

The agent chose option 2 for the code and option 1 for tidy.

- `layoutBoxes(boxes, action)` in `board-model/src/layout.ts` returns the new place of each box that moves.
- The actions are `align-left`, `align-centre`, `align-right`, `align-top`, `align-middle`, `align-bottom`, `distribute-horizontal`, `distribute-vertical`, and `tidy`.
- Align takes the outer edge or the centre of the selection's bounding box.
- Distribute keeps the two outer boxes and sets equal gaps between the rest, in order along the axis. It needs three boxes.
- Tidy orders the boxes in reading order, then places them on a grid from the selection's top-left corner, with a 24 pixel gap.
- A locked item stays in place and still counts for the bounding box.
- The selection bar and the item toolbar gain an **Arrange** menu with the nine actions. Each action is one undo step.
- `POST /api/v1/canvases/{canvasId}/layout` takes 2 to 500 sticky or item ids and an action. It writes every move in one transaction. The MCP tool `layout_items` calls it.

## Consequences

- A messy group turns neat in one step, for people and agents.
- An agent can line up stickies and items together, which the page can't do while its two selections stay apart.
- Tidy leaves wide gaps when the boxes differ much in size.
