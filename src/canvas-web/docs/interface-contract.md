---
title: "Interface Contract: Canvas Web"
summary: "The routes, settings, page contract, view controls, and modules of the canvas page."
status: "active"
version: "0.4.0"
---
# Interface Contract - Canvas Web

**Component:** canvas-web
**Package:** `@event-storming/canvas-web`

## Routes

| Path | Behaviour |
|------|-----------|
| `/c/{canvasId}` | Opens that canvas when the id matches `^[a-z0-9-]{1,64}$` |
| `/` or any other path | Replaces the URL with `/c/{random UUID}` through `history.replaceState` and opens that canvas |

nginx sends every path to `index.html`.

## Settings

| Setting | When read | Default |
|---------|-----------|---------|
| `VITE_SYNC_URL` | Build time | `ws://{page hostname}:1234` when empty |
| `perf` query parameter | Each page load | Off. The value `1` turns on frame timing. |

## Page contract

The end-to-end suite and assistive technology rely on these elements.

| Element | Role or label | Content |
|---------|---------------|---------|
| Heading | `h1` | The canvas id |
| Status line | role `status` | "Connected" or "Disconnected" |
| Palette | `select`, label "Sticky kind" | The eight kind names in legend order. It starts on "Domain event". |
| Text box | label "Sticky text" | Up to 500 characters (`maxLength`) |
| Button | "Add sticky" | Adds a sticky of the selected kind with the text box value, then clears the box |
| Legend | role `list`, label "Legend" | One item per kind in legend order: a hidden swatch of its fill and shape, then its name |
| Zoom group | role `group`, label "Zoom" | The three buttons below, then the zoom readout |
| Zoom out | button "Zoom out" | Zooms by 1/1.25 about the centre of the scene. Disabled at 10% and until PixiJS starts. |
| Zoom in | button "Zoom in" | Zooms by 1.25 about the centre of the scene. Disabled at 400% and until PixiJS starts. |
| Reset view | button "Reset view" | Sets the view to x 0, y 0, scale 1. Disabled until PixiJS starts. |
| Zoom level | `output`, role `note`, label "Zoom level" | The scale as a rounded percentage, such as "100%". The role keeps the readout out of the `status` role. |
| List | role `list`, label "Stickies" | One item per sticky, in `listStickies` order. Each item holds a label that reads "{kind name}: {text}", such as "Command: Place order", then an "Edit" and a "Delete" button. |
| Edit button | button, accessible name "Edit {kind name}: {text}" | Opens the edit form in its item. One form opens at a time. Carries `aria-expanded`. |
| Delete button | button, accessible name "Delete {kind name}: {text}" | Calls `deleteSticky`. Focus moves to the "Edit" button of the next item, or to the "Sticky text" box when no item follows. |
| Edit form | role `form`, label "Edit sticky" | Fields "Text" (up to 500 characters), "Kind" (the eight names), "X", and "Y" (number inputs), then "Save" and "Cancel". The fields start with the values of the sticky, and "Text" takes focus. |
| Save | button in the edit form | Disabled while "X" or "Y" holds no finite number. Calls `updateSticky` with the fields changed since the form opened, closes the form, and returns focus to the "Edit" button. |
| Cancel | button in the edit form | Closes the form, writes nothing, and returns focus to the "Edit" button |
| Canvas file group | role `group`, label "Canvas file" | The two buttons, the hidden file input, and the message line |
| Export JSON | button "Export JSON" | Downloads `{canvasId}.json` with the canvas as JSON. Writes nothing to the document. |
| Import JSON | button "Import JSON" | Opens the file picker through the hidden input |
| File input | file input, label "Canvas JSON file" | Accepts `.json` and `application/json`. Hidden visually and out of the tab order. It resets after each file, so the same file can load again. |
| Import status | role `status` | "Imported {n} sticky. Skipped {m}." or "Imported {n} stickies. Skipped {m}." The line stays hidden until an import succeeds. The page holds this and the connection line as `status` elements, so tests filter by text. |
| Import alert | role `alert` | "Import failed: {reason}". The reason comes from `CanvasJsonError`, or reads "the file is too large" or "the file could not be read". |
| Scene | `aria-hidden` | The PixiJS canvas. A primary-button drag on a sticky moves it. A primary-button drag on empty canvas pans the view. |

The edit form closes when its sticky goes, in this client or another.

## Canvas file

`CanvasJsonControls` runs in the browser and calls `board-model` (ADR-0012).

- Export calls `exportCanvas`, then `serialiseCanvas`. It saves the text as a download named `{canvasId}.json` with type `application/json`.
- Import checks the file size first. A file over 5 MB fails with "Import failed: the file is too large", and the page does not read it.
- Import then calls `parseCanvasJson` and `importCanvas`. A failure in parse leaves the document unchanged and shows the alert.
- The singular "sticky" appears when the added count is 1.
- A new attempt clears the previous message.
- Imported stickies reach other clients through the Yjs document, like any other write.

## View

The view holds a pan and a zoom, as `{ x, y, scale }` from `src/viewport.ts`. The scene applies it to its world layer.

- The view lives in this browser. It never enters the Yjs document.
- The scale runs from 0.1 (10%) to 4 (400%). A new page starts at 1 (100%).
- A primary-button drag on empty canvas pans by the pointer movement.
- A wheel event without Ctrl or Meta pans by (-deltaX, -deltaY).
- A wheel event with Ctrl or Meta zooms by `Math.exp(-deltaY * 0.01)` at the pointer. A trackpad pinch sends Ctrl in Chromium.
- The scene calls `preventDefault` on each wheel event.
- A reload resets the view to the default.

Each sticky outside the view and a margin of 100 screen pixels draws with `visible = false`. The scene checks this after each view change and each document change. Below a scale of 0.5 the scene hides the kind name and the text of every sticky. The shape stays visible.

## Performance flag

The URL flag `?perf=1` turns on frame timing. With it, the scene records each render as a `performance.measure` named `canvas-render`. Without it, the scene records no entry. The performance suites in `src/e2e` read these measures.

## Drag

Each sticky node has `eventMode = "static"` and `cursor = "grab"`, and starts a drag on `pointerdown`. The sticky stops that event, so the stage does not pan. The stage has `eventMode = "static"` and `hitArea = app.screen`, and listens for `pointermove`, `pointerup`, and `pointerupoutside`.

- A move only places the node locally. Sync updates leave the dragged node where the pointer holds it.
- The drag converts each pointer position through the layer transform. A drag at any zoom lands the sticky under the pointer.
- Pointer up writes the end position once through `updateSticky` (NFR-004). A drag whose sticky no longer exists writes nothing.
- The node keeps the offset at which the pointer grabbed it.

Each added sticky takes the next cell of a grid with 5 columns, 240 px wide and 200 px tall. A cell fits the largest kind.

## Kind styles

`src/stickyStyles.ts` holds the style table of ADR-0006. The legend, the list, and the scene all read it.

- Each kind maps to a display name, a fill, a width, a height, and a rotation.
- All text uses `#1a1a1a`. Its lowest contrast ratio is 5.29:1, on the hotspot fill.
- A kind outside the eight ids takes the domain-event style and name (R-003).
- The scene draws the kind name in bold above the text, with a thin outline round each shape.
- The hotspot draws as a 120 px square turned 45 degrees. Its labels stay upright inside it.
- Below 50% zoom the scene draws the shape only. The shape keeps its colour, size, and outline.

## Network

`connectCanvas` opens one Hocuspocus provider per page. The document name is the canvas id.

## Modules

| Export | File | Contract |
|--------|------|----------|
| `CanvasPage` | `src/CanvasPage.tsx` | Props `canvasId` and `session`. Renders the page contract and holds the scale and the view controls. |
| `StickyScene` | `src/StickyScene.tsx` | Props `stickies`, optional `onMove(id, position)`, optional `onViewReady(controls)`, and optional `onScaleChange(scale)`. Draws each sticky in its kind style with PixiJS, applies the view, and culls. `onViewReady` gets `SceneControls` (`zoomBy(factor)`, `reset()`) once the scene runs, and `null` when it stops. `onScaleChange` gets the scale at the start and after each change. |
| `CanvasJsonControls` | `src/CanvasJsonControls.tsx` | Props `doc` and `canvasId`. Renders the "Canvas file" group, runs export and import, and shows the status or alert. |
| `ZoomControls` | `src/ZoomControls.tsx` | Props `scale`, `ready`, `onZoomIn`, `onZoomOut`, and `onReset`. Renders the "Zoom" group and the "Zoom level" output. Buttons stay disabled while `ready` is false. |
| `viewport` functions | `src/viewport.ts` | `screenToWorld`, `worldToScreen`, `panBy`, `zoomAt`, and `visibleRect`. Constants `MIN_SCALE` (0.1), `MAX_SCALE` (4), and `DEFAULT_VIEWPORT`. No PixiJS or DOM dependency. |
| `isVisible`, `labelsVisible`, `CULL_MARGIN`, `LABEL_MIN_SCALE` | `src/sceneCulling.ts` | `isVisible(rect, bounds, scale)` tests overlap with a margin of 100 screen pixels. `labelsVisible(scale)` is true at or above 0.5. No PixiJS dependency. |
| `StickyEditForm` | `src/StickyEditForm.tsx` | Props `sticky`, `onSave(patch)`, and `onCancel()`. Renders the "Edit sticky" form. `patch` is a `StickyPatch` that holds only the changed fields. |
| `KindSelect` | `src/KindSelect.tsx` | Props `id`, `value`, and `onChange(kind)`. A `select` of the eight kind names in legend order. The palette and the edit form use it. |
| `createDragHandler(commit)` | `src/dragHandler.ts` | Returns a `DragHandler` with no PixiJS dependency: `start(id, origin, pointer)`, `move(pointer)` returns `{ id, x, y }` or `null`, `end(pointer)` calls `commit(id, { x, y })` once, and `activeId()` |
| `KindLegend` | `src/KindLegend.tsx` | Renders the "Legend" list from the style table |
| `STICKY_STYLES` | `src/stickyStyles.ts` | `Record<StickyKind, StickyStyle>` in legend order. `StickyStyle` holds `name`, `fill`, `width`, `height`, and `rotation` in degrees. |
| `STICKY_TEXT_COLOUR` | `src/stickyStyles.ts` | `"#1a1a1a"` |
| `styleForKind(kind)` | `src/stickyStyles.ts` | Returns the style of a kind id. Any other value returns the domain-event style. |
| `connectCanvas(canvasId, url)` | `src/session.ts` | Returns a `CanvasSession`: `doc`, `status`, `onStatus(listener)`, and `destroy()` |
| `ConnectionStatus` | `src/session.ts` | `"connected"` or `"disconnected"` |
