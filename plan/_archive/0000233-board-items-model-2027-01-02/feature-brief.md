---
title: "Feature brief - 0000233-board-items-model"
summary: "Bundle 2 of the twenty-second goal: one synced item model, a shape library with text, a pen, a highlighter, and an eraser, free text, and plain stickies."
---
# Feature brief - 0000233-board-items-model

## Rows

- 0000233-board-items-model: a general item model for shapes, drawings, images, and text.
- 0000234-shape-library: a shape library with text inside.
- 0000235-pen-highlighter-eraser: a pen, a highlighter, and an eraser.
- 0000236-text-and-plain-stickies: free text and plain stickies.

## Goal

The twenty-second goal asks the board to close the gap with Miro and FigJam, so a team can run any workshop on it. ADR-0237 puts a general item model first, so later bundles build on one model.

## Problem

A team that runs a retro or a brainstorm finds only EventStorming stickies, lanes, frames, and connectors. Nobody can draw a box, sketch an idea, circle a sticky, or write a note in any colour. An agent can't draw either.

## Users

- A facilitator or participant on a laptop or a phone.
- An agent that works through the MCP server or the agent API.

## User stories

- US-001: As a participant, I place shapes from a library and type text inside them, so that I sketch a flow or a diagram.
- US-002: As a participant, I draw with a pen or a highlighter and rub strokes out, so that I annotate the board by hand.
- US-003: As a participant, I place free text and plain stickies in any colour, so that a retro or a brainstorm needs no EventStorming kind.
- US-004: As an agent, I change items through the MCP server and the API, so that I draw and write as people do.
- US-005: As a participant, I undo and lock items, so that items behave like the rest of the board.
- US-006: As a participant, I find items in the board file, image, and snapshots, so that the board keeps what I draw.

## Acceptance criteria

- Items sync live between two pages and survive a reload and a sync server restart.
- The sync server refuses an item that breaks the item rules.
- Two fingers still pan and zoom while a pen tool is on.
- Each tool works in Chromium, Firefox, and WebKit, and on a phone viewport.
- The performance gate stays green.

## Scenario Paths

1. Happy path: a person picks the shape tool, taps the board, types text into the new shape, and a second person sees it at once.
2. First-run path: a board with no items opens as before. The first item creates the `items` root.
3. Error path: a client sends an item with an unknown type or too many points. The sync server refuses the update, and the board stays as it was.
4. Cross-session continuity: a stroke in progress lives only on the page until the pointer lifts. A lost link loses only that stroke. Stored items come back from the server.
