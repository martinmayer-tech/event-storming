---
title: "Scope - Infinite canvas and performance"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.3.0"
---
# Scope - Infinite canvas and performance

**Feature:** 0000003-infinite-canvas
**Version:** 0.3.0

## In Scope

- A pure viewport module with pan, zoom at a point, and screen and canvas conversion (ADR-0008).
- Pan by drag on empty canvas and by scroll. Zoom at the pointer with Ctrl or Cmd and the wheel, or a pinch.
- Zoom buttons, a reset button, and a "Zoom level" readout. Zoom runs from 10% to 400%.
- Culling of stickies outside the view, and hidden text below 50% zoom.
- `canvas-render` performance measures when the URL holds `?perf=1`.
- A seed script that writes 2,000 stickies through a Hocuspocus provider.
- `pnpm perf:gpu` with its JSON and Markdown report (ADR-0009).
- `pnpm perf:ci` with a stored baseline, a 10% gate, and a "Performance gate" CI job.

## Out of Scope

- A shared or saved view. Each collaborator keeps their own view.
- Placing new stickies in the current view. The list shows every sticky.
- A minimap.
- Sync latency under injected network delay and 20 collaborators (row 6).

## Deferred

- Keyboard pan and zoom on the canvas itself (row 11). Blocks full keyboard coverage. The zoom buttons work from the keyboard now.
- A run of `pnpm perf:gpu` on a MacBook. Blocks a verified 60 fps claim. The human runs it, as the session has no MacBook.
