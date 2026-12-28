---
title: "Backlog Entry: 0000189 - A tidy board after an agent builds it"
summary: "The layout an agent leaves behind looks poor. The MCP needs a real auto-layout that places events, lanes, hotspots, and arrows cleanly."
status: "open"
priority: "high"
theme: "agents"
---
# Backlog Entry: 0000189 - A tidy board after an agent builds it

**Source feature:** 0000183-mcp-board-building (bundle 5 trial)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-28

---

## Problem

After the MCP session finished building this project's board on 2026-12-28, the human said the layout "looks terrible". The tools give the agent no help beyond one row of events, so the agent places everything by hand.

## Suggested Action

- An `arrange_board` tool, and a layout option on batch adds, place stickies on a grid. Events run left to right in time order, with one row per lane. People and systems sit above their event, and hotspots and opportunities below it.
- Stickies never overlap, and spacing stays even across lanes.
- Pivotal events get a clear gap and their line. Frames grow to fit what they hold.
- Connectors route around stickies where they can.
- The same layout is available in the app as **Tidy up**, with undo.
- A screenshot test checks the layout of a seeded board.

## Pivotal event lines (human, 2026-12-28)

Today each pivotal event draws a solid red line through the middle of its sticky, and its name hides under the top bar. The book marks a pivotal event with coloured tape below the sticky, as a boundary between phases, and names no colour. The human asked for "dotted black line would be better and a lane at the top for Pivotal events where they can be labelled".

- Draw each pivotal line as a thin dotted black line. It starts at the bottom edge of its sticky and runs down the board as a phase boundary.
- Add a fixed **Pivotal events** lane across the top of the board. Each pivotal event gets a label there, above its line, that people can edit, such as "Phase 2: signed in".
- The lane stays visible under the top bar while people scroll down.
- Labels in the lane move with their line, and moving a pivotal sticky moves both.

## Why Deferred

The human filed it after the bundle 5 trial on 2026-12-28. Bundle 6 of the nineteenth goal takes it up.
