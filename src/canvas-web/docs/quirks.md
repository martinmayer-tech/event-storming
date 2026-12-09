---
title: "Quirks: Canvas Web"
summary: "Unusual behaviour in the canvas page and the reasons for it."
status: "active"
version: "0.2.0"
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
| Q-5 | After a delete, the next added sticky can land on an existing one | The grid cell comes from the sticky count, which drops on delete | `src/CanvasPage.tsx`, `nextPosition` |
| Q-6 | The edit form keeps its draft when another client changes the sticky. Save overwrites a remote change only in the fields this collaborator changed. | Save sends only the fields changed since the form opened | `src/StickyEditForm.tsx` |
| Q-7 | A remote move of a sticky under drag shows only after pointer up, and the drag's end position then wins | The scene skips sync positions for the dragged node, so it does not jump under the pointer | `src/StickyScene.tsx`, `updateSticky` |
| Q-8 | A drag that ends at the stored position writes nothing | `updateSticky` in `board-model` skips unchanged fields | `src/dragHandler.ts` |

## Effect on change

- Keep the "Stickies" list. Tests and assistive technology depend on it.
- Q-4 and Q-5 overlaps can be fixed by a drag or the edit form.
- Keep the drag write on pointer up only. NFR-004 allows one update per drag.
