---
title: "Feature brief - 0000245-rich-text"
summary: "Bundle 5 of the twenty-second goal: rich text, pasted images and files, link previews, tables, and a text paste that turns lines into stickies."
---
# Feature brief - 0000245-rich-text

## Rows

- 0000245-rich-text: rich text with bold, lists, and links.
- 0000246-images-and-files: pasted images and files.
- 0000247-link-previews: link previews.
- 0000248-tables: tables.
- 0000249-paste-lines-to-stickies: a text paste turns lines into stickies.

## Goal

The twenty-second goal asks the board to close the gap with Miro and FigJam. Bundles 2 to 4 gave the board items, connectors, layout, search, and tags. This bundle brings outside content onto the board and lets text carry emphasis, lists, and links.

## Problem

Item text is plain. Nobody can stress a word, write a list, or leave a link. Nobody can paste a screenshot, drop a document, or share a web page as a card. A team can't lay out a grid of facts. A pasted list of notes stays in the clipboard, and someone must type each sticky. Agents can do none of this either.

## Users

- A facilitator or participant on a laptop or a phone.
- An agent that works through the MCP server or the agent API.

## User stories

- US-001: As a participant, I make words bold or italic, write bullet and numbered lists, and add links in stickies, shapes, and free text.
- US-002: As a participant, I paste or drop an image or a file onto the board. Everyone sees the image, or a file card that opens the file.
- US-003: As a participant, I paste a web address. The board shows a card with the page title, a short description, and an image.
- US-004: As a participant, I place a table, add and remove rows and columns, and type in its cells.
- US-005: As a participant, I paste several lines of text and get one sticky per line in a tidy grid.
- US-006: As an agent, I do each of these through the MCP server and the API.

## Acceptance criteria

- Item text takes bold, italic, bullet and numbered lists, and links, in a Markdown subset. The board draws the styles, and no text ever runs as script. The editor offers Bold, Italic, List, and Link buttons and keys.
- Search finds formatted text by its words, and it finds link titles, table cells, and file names.
- An upload of up to 10 MB lands in server storage. The server checks the real type, strips image metadata, and never serves a file as HTML. Backups, offsite copies, and the rebuild carry the files.
- A link preview fetches only public addresses, checks each redirect again, and stops at a size cap and a timeout. It keeps text only, with no script.
- A table holds 1 to 50 rows and 1 to 20 columns. People type in cells, and agents fill them.
- Pasting two or more lines makes one plain sticky per line, in a grid, as one undo step.
- Each feature works on a phone viewport, in Chromium, Firefox, and WebKit, and through MCP tools. The phone rail gains no height.
- The performance gate stays green.

## Scenario Paths

1. Happy path: a person pastes three lines, an image, and a web address. A second person sees three stickies, the image, and a link card.
2. First-run path: a board with no new item types opens as before, and plain text draws as before.
3. Error path: the server refuses an HTML file as an image, a file over 10 MB, and a private address. The board stays as it was.
4. Cross-session continuity: stored files live in PostgreSQL and items in the document. Every page, snapshot, and restore draws the same board.
