---
title: "Feature brief - 0000237-connector-styles"
summary: "Bundle 3 of the twenty-second goal: straight, elbow, and curved connectors with labels between any items, elbows that route around items, snapping with guides, and align, distribute, and tidy."
---
# Feature brief - 0000237-connector-styles

## Rows

- 0000237-connector-styles: straight, elbow, and curved connectors with labels.
- 0000238-connector-routing: connectors that route around items.
- 0000239-snapping-and-guides: snapping and alignment guides.
- 0000240-align-distribute-tidy: align, distribute, and tidy any selection.

## Goal

The twenty-second goal asks the board to close the gap with Miro and FigJam. Bundle 2 gave the board shapes, strokes, free text, and plain stickies. This bundle joins them with connectors and lines them up.

## Problem

A connector joins only two EventStorming stickies, as one straight arrow with no label. Nobody can join two shapes, draw an elbow or a curve, or name a line. A dragged item lands wherever the pointer stops, so a neat diagram takes many small nudges. Nobody can line up or spread a selection, and an agent can't either.

## Users

- A facilitator or participant on a laptop or a phone.
- An agent that works through the MCP server or the agent API.

## User stories

- US-001: As a participant, I join any two items with a straight, elbow, or curved connector, so that I draw a flow.
- US-002: As a participant, I pick a connector's arrowheads and write a label on it, so that the line says what it means.
- US-003: As a participant, I see an elbow connector go around the items in its way, and find a new way when an item moves.
- US-004: As a participant, I see a dragged item snap to nearby edges and centres, so that things line up.
- US-005: As a participant, I align, distribute, or tidy a selection, so that a messy group turns neat in one step.
- US-006: As an agent, I make and change connectors and lay out a set of items through the MCP server and the API.

## Acceptance criteria

- A connector joins any two of a sticky, a shape, a text, a plain sticky, or a stroke, and syncs live between two pages.
- The EventStorming connectors keep drawing, export, and report as before.
- An elbow connector never crosses an item between its ends when a way around exists.
- Snapping shows a guide and lands on the matched edge or centre. Alt, or Option, turns it off for one drag.
- Align, distribute, and tidy are one undo step each, for stickies and for items.
- Each feature works on a phone viewport, in Chromium, Firefox, and WebKit, and through MCP tools.
- The performance gate stays green.

## Scenario Paths

1. Happy path: a person picks the connector tool, drags from a shape to a plain sticky, picks elbow, and types a label. A second person sees the labelled elbow at once.
2. First-run path: a board with old connectors opens and draws them as straight arrows, with no write.
3. Error path: a client writes a connector with an unknown style or a label of 500 characters. The sync server refuses the update, and the board stays as it was.
4. Cross-session continuity: the route lives on no server. Each page works it out from the items, so two pages draw the same path after any move.
