---
title: "Quirks: Canvas Web"
summary: "Unusual behaviour in the canvas page and the reasons for it."
status: "active"
version: "0.1.0"
---
# Quirks - Canvas Web

**Component:** canvas-web

## Quirks

| ID | Quirk | Reason | Where |
|----|-------|--------|-------|
| Q-1 | When PixiJS fails to start, the scene stays empty and the DOM list remains the only view | WebGL can fail in headless or old browsers. The page logs a console warning and keeps working. | `src/StickyScene.tsx` |
| Q-2 | The main JavaScript chunk holds over 500 kB, and Vite warns on build | `pixi.js` sits in the main bundle | `vite build` output |
| Q-3 | The form adds a sticky with empty text | `board-model` accepts 0 to 500 characters, and the page adds no extra check | `src/CanvasPage.tsx` |
| Q-4 | Two clients that add a sticky at the same moment can place both in one grid cell | Each client picks the cell from its own sticky count | `src/CanvasPage.tsx`, `nextPosition` |

## Effect on change

- Keep the "Stickies" list. Tests and assistive technology depend on it.
- Stickies cannot move until roadmap row 2, so Q-4 overlaps stay on the canvas.
