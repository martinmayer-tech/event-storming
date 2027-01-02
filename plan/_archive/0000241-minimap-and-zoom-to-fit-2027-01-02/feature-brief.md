---
title: "Feature brief - 0000241-minimap-and-zoom-to-fit"
summary: "Bundle 4 of the twenty-second goal: a minimap and zoom to fit, mind maps with auto-layout, search across the board, and tags on stickies and items."
---
# Feature brief - 0000241-minimap-and-zoom-to-fit

## Rows

- 0000241-minimap-and-zoom-to-fit: a minimap and zoom to fit.
- 0000242-mind-map: mind maps with auto-layout.
- 0000243-board-search: search across the board.
- 0000244-tags: tags on items.

## Goal

The twenty-second goal asks the board to close the gap with Miro and FigJam. Bundles 2 and 3 gave the board items, connectors, and layout. This bundle helps people find their way around a large board and sort what is on it.

## Problem

On a large board, people lose their place. The Fit button shows the stickies only, so shapes, text, and frames can sit off screen. No map shows where the view sits on the board. Nobody can grow a mind map, and a tree drawn by hand takes many moves. Nobody can find a word on the board, and nobody can group items by a label across the board. Agents can do none of this either.

## Users

- A facilitator or participant on a laptop or a phone.
- An agent that works through the MCP server or the agent API.

## User stories

- US-001: As a participant, I see a minimap of the whole board with my view on it. A click or a tap on it takes me there.
- US-002: As a participant, I zoom to fit the whole board or my selection with a button or a key.
- US-003: As a participant, I grow a mind map from a central topic with a key press per branch. The board lays it out as it grows.
- US-004: As a participant, I search the text on the board and step through the matches.
- US-005: As a participant, I tag stickies and items, and filter the board by a tag.
- US-006: As an agent, I search the board, set tags, build a mind map, and see chosen items, through the MCP server and the API.

## Acceptance criteria

- The minimap draws every sticky, item, and frame, and the view box. A click or drag on it moves the view there. It hides on a phone until a person opens it.
- Zoom to fit shows every sticky, item, and frame. Shift+1 fits the board and Shift+2 fits the selection.
- Tab adds a child topic and Enter adds a sibling. The map lays out again after each add, edit, or delete, in one undo step.
- Search finds text on stickies, notes, items, frames, lanes, connector labels, and tags, ignoring case and accents. Enter steps to the next match and Shift+Enter to the one before.
- Each sticky and item takes up to 10 tags. A tag filter dims everything without the tag.
- Each feature works on a phone viewport, in Chromium, Firefox, and WebKit, and through MCP tools.
- The performance gate stays green.

## Scenario Paths

1. Happy path: a person adds a mind map, presses Tab twice and Enter once, and types each topic. A second person sees the laid-out map at once. The first person searches for one topic and lands on it.
2. First-run path: a board with no tags and no topics opens as before, and the minimap draws the stickies it holds.
3. Error path: a client writes a sticky with 11 tags or a topic whose parent is not a UUID. The sync server refuses the update, and the board stays as it was.
4. Cross-session continuity: the topic places live in the document. Each page draws the same map, and the search and tag filter read the same document.
