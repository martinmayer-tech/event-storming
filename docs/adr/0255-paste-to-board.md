---
title: "ADR 0255: One paste rule for files, links, and lines"
summary: "A paste on the board places files first, then a single web address as a link card. Other text becomes one plain sticky per line, in a near-square grid at the view centre. Each paste is one undo step. A Paste field and an Upload button give phones the same paths."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0255 - One paste rule for files, links, and lines

**Feature:** 0000249-paste-lines-to-stickies
**Component:** canvas-web
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T11:30:10Z

## Context

Row 0000249 asks that pasting several lines places one sticky per line in a tidy grid. Rows 0000246 and 0000247 paste files and web addresses. One paste can carry text and files at once. A phone offers no paste on a canvas. Its rail must not grow taller (0000267).

## Options for the order

1. **Files, then a single web address, then lines.** A screenshot paste carries a file, and a copied address is one line.
2. **Ask the person each time.** It adds a dialog to every paste.

## Options for the grid

1. **A near-square grid at the view centre.** The stickies land in sight and ready to cluster.
2. **One column.** A long list runs off screen.

## Decision

The agent chose order option 1 and grid option 1.

- The page reads a paste only when focus sits on the board, not in a field.
- A paste with files uploads each one. An image becomes an `image` item and any other file a `file` item. They sit side by side from the view centre.
- A paste of one line that holds only an `http` or `https` address becomes a link card (ADR-0253).
- Any other text becomes one plain sticky per non-empty line, trimmed, up to 200 lines. Bullet and number marks at the start of a line go.
- `gridOfLines(lines, centre)` in `board-model/src/pasteGrid.ts` places them. The grid takes `ceil(sqrt(n))` columns of 160 pixel stickies, with a 24 pixel gap, centred on the view.
- The whole paste is one undo step. The new stickies end up selected.
- A drop of files on the board places them at the drop point.
- The rail's Draw group gains **Upload** and **Paste**. **Upload** opens the file picker, and **Paste** opens a field. Text pasted or typed there follows the same rule. Both add width to the one-row phone rail and no height.
- `POST /api/v1/canvases/{canvasId}/items/lines` runs the same grid for agents, with `text`, `x`, `y`, and an optional colour. The MCP tool is `add_stickies_from_text`.

## Consequences

- One rule covers every paste on a laptop. Phones reach it through two buttons.
- Agents turn notes into stickies with the same grid as people.
- A paste of rich text from another app keeps only its words.
- A person may not expect one sticky from a single line that is not an address.
