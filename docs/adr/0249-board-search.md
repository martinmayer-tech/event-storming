---
title: "ADR 0249: One board search over a list of sources"
summary: "A pure search in board-model reads stickies, notes, items, frames, lanes, connector labels, and tags, ignoring case and accents, in reading order. Bundle 6 adds comments as one more source."
status: "accepted"
component: "board-model"
version: "0.1.0"
---
# ADR-0249 - One board search over a list of sources

**Feature:** 0000243-board-search
**Component:** board-model
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T09:43:41Z

## Context

Row 0000243 asks that a person finds any text on stickies, shapes, text, and comments, and steps through the matches. Comments arrive in bundle 6. Agents need the same search through the MCP server.

## Options

1. **A search index on the server.** PostgreSQL full text would need the canvas text copied out of the document on each change, and the page would wait for the network.
2. **A pure function over the document.** The page runs it on its own copy, and the server runs it for agents.
3. **The browser's own find.** It reads the DOM, and the board draws on a canvas.

## Decision

The agent chose option 2.

- `searchBoard(doc, { query, tag, limit })` reads a list of sources. Each source gives entries with a kind, an id, a field, the text, and a box.
- The sources read stickies (text and note), items (text), frames and lanes (name), connectors (label), and tags. Bundle 6 adds a comments source to the list.
- The match ignores case and accents, with Unicode NFKD folding. A query holds 1 to 200 characters.
- Matches run top to bottom, then left to right, by the top-left corner of their box.
- A `tag` alone lists every holder of that tag.
- The REST route is `GET /search`. The MCP tool is `search_board`. Neither logs the query.

## Consequences

- One source list serves the page, the route, and the tool. A new board kind adds a source in one place.
- A search over 20,000 stickies runs on the page thread. A unit test bounds it at 50 milliseconds.
- The search finds whole text only. It offers no fuzzy match.
