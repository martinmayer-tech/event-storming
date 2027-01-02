---
title: "ADR 0251: Rich text as a Markdown subset drawn as PixiJS tagged runs"
summary: "Item and sticky text takes bold, italic, bullet and numbered lists, and links as a Markdown subset in the existing text fields. A pure parser in board-model feeds the board, the image export, and search, and no markup reaches the DOM."
status: "proposed"
component: "board-model"
version: "0.1.0"
---
# ADR-0251 - Rich text as a Markdown subset drawn as PixiJS tagged runs

**Feature:** 0000245-rich-text
**Component:** board-model
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T11:30:10Z

## Context

Row 0000245 asks for bold, lists, and links in stickies, shapes, and free text, kept in sync and in exports. Item text is a plain string of at most 2,000 code points (ADR-0240). The board draws on a WebGL canvas, not in the DOM. Agents write text through REST and MCP, and they already write Markdown well.

## Options for the store

1. **Yjs rich text (`Y.Text` with format attributes).** Each item would hold a nested type, which breaks the flat item maps of ADR-0240. Every reader, agent tool, and export would need a new format.
2. **A Markdown subset in the existing `text` fields.** No schema change. Agents write it directly, and old clients show the raw marks.
3. **HTML in the text fields.** It invites script and needs a sanitiser on every reader.

## Options for drawing

1. **HTML text through `foreignObject`.** It puts markup into an SVG that the browser parses.
2. **PixiJS tagged runs (`tagStyles`).** PixiJS 8.23 draws each run on a 2D canvas. Only named tags take a style, and every other character draws as text.

## Decision

The agent chose store option 2 and drawing option 2.

- The subset:
  - `**bold**` and `*italic*` or `_italic_`, with no space inside the marks
  - a line that starts `- `, `* `, or `+ ` is a bullet, and draws a dot
  - a line that starts with a number, a full stop, and a space is a numbered item
  - `[label](address)` is a link, where the address starts `http://`, `https://`, or `mailto:`
- Any other mark stays as typed. A link with another scheme stays as plain text, so `javascript:` never becomes a link.
- `parseRichText(text)` in `board-model/src/richText.ts` returns lines of runs, each with its text and its bold, italic, and link marks. `plainText(text)` returns the words with the marks gone, and `linksOf(text)` returns each link.
- The page turns runs into PixiJS tagged text with three private tag names. Before it adds tags, it puts a zero-width space after each `<` in the text, so typed tags draw as text.
- Shapes, free text, plain stickies, and topics draw every style. An EventStorming sticky draws the styles when its text fits at full size. When the fit rule of ADR-0199 shrinks or clips it, the sticky draws plain words.
- The editor keeps its textarea. A format bar over it offers **Bold**, **Italic**, **List**, and **Link**. Ctrl or Cmd with B, I, or K does the same.
- A selected item with links shows **Open link** in its toolbar. It opens the address in a new tab with `noopener` and `noreferrer`.
- The board image draws the plain words with bullets and numbers, from the same parser. Bold, italic, and link colour stay on the board.
- Search, the report, and the CSV writers read `plainText`, so a search for two words matches across a bold mark.

## Consequences

- Agents and people share one text format, and a snapshot or a file keeps the marks with no new field.
- No markup reaches the DOM, so text can't run script on the board.
- An old page shows the raw marks until it reloads.
- The editor shows the marks, not the styles, while a person types.
