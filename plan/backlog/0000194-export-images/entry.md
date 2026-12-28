---
title: "Backlog Entry: 0000194 - Export a board as an image"
summary: "People can export only the JSON canvas file. They need PNG and SVG images of a board, a frame, a selection, or the current view."
status: "open"
priority: "high"
theme: "export"
---
# Backlog Entry: 0000194 - Export a board as an image

**Source feature:** none

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-28

---

## Problem

The only export is the JSON canvas file. A facilitator who wants a picture of the board for a slide, a ticket, or a wrap-up note has to take screenshots. A screenshot holds only the current view, and a whole board at a low zoom is unreadable. The book's wrap-up step starts with photos of the model, and the app has no equivalent.

## Suggested Action

- Add **Export image** to the board menu, with PNG and SVG.
- Let people choose the area:
  - the whole board
  - one frame or lane
  - the selected stickies
  - the current view
- Offer a scale (1x, 2x, 4x) and a transparent or plain background.
- Let people choose what to include: lanes, frames, connectors, pivotal lines, the Pivotal events lane, author names, and the grid.
- Render large boards in tiles so the browser stays responsive, and cap the pixel size with a clear message.
- Write the board name and export time into the file metadata.
