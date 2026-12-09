---
title: "Interface Contract: Canvas Web"
summary: "The routes, settings, page contract, and modules of the canvas page."
status: "active"
version: "0.2.0"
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
| List | role `list`, label "Stickies" | One item per sticky, in `listStickies` order. Each item holds a label that reads "{kind name}: {text}", such as "Command: Place order", then an "Edit" and a "Delete" button. |
| Edit button | button, accessible name "Edit {kind name}: {text}" | Opens the edit form in its item. One form opens at a time. Carries `aria-expanded`. |
| Delete button | button, accessible name "Delete {kind name}: {text}" | Calls `deleteSticky`. Focus moves to the "Edit" button of the next item, or to the "Sticky text" box when no item follows. |
| Edit form | role `form`, label "Edit sticky" | Fields "Text" (up to 500 characters), "Kind" (the eight names), "X", and "Y" (number inputs), then "Save" and "Cancel". The fields start with the values of the sticky, and "Text" takes focus. |
| Save | button in the edit form | Disabled while "X" or "Y" holds no finite number. Calls `updateSticky` with the fields changed since the form opened, closes the form, and returns focus to the "Edit" button. |
| Cancel | button in the edit form | Closes the form, writes nothing, and returns focus to the "Edit" button |
| Scene | `aria-hidden` | The PixiJS canvas. Each sticky can be dragged with the primary pointer button. |

The edit form closes when its sticky goes, in this client or another.

## Drag

Each sticky node has `eventMode = "static"` and `cursor = "grab"`, and starts a drag on `pointerdown`. The stage has `eventMode = "static"` and `hitArea = app.screen`, and listens for `pointermove`, `pointerup`, and `pointerupoutside`.

- A move only places the node locally. Sync updates leave the dragged node where the pointer holds it.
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

## Network

`connectCanvas` opens one Hocuspocus provider per page. The document name is the canvas id.

## Modules

| Export | File | Contract |
|--------|------|----------|
| `CanvasPage` | `src/CanvasPage.tsx` | Props `canvasId` and `session`. Renders the page contract. |
| `StickyScene` | `src/StickyScene.tsx` | Props `stickies` and optional `onMove(id, position)`. Draws each in its kind style with PixiJS. Reuses nodes by sticky id and restyles a node when its kind changes. Calls `onMove` once at the end of each drag. |
| `StickyEditForm` | `src/StickyEditForm.tsx` | Props `sticky`, `onSave(patch)`, and `onCancel()`. Renders the "Edit sticky" form. `patch` is a `StickyPatch` that holds only the changed fields. |
| `KindSelect` | `src/KindSelect.tsx` | Props `id`, `value`, and `onChange(kind)`. A `select` of the eight kind names in legend order. The palette and the edit form use it. |
| `createDragHandler(commit)` | `src/dragHandler.ts` | Returns a `DragHandler` with no PixiJS dependency: `start(id, origin, pointer)`, `move(pointer)` returns `{ id, x, y }` or `null`, `end(pointer)` calls `commit(id, { x, y })` once, and `activeId()` |
| `KindLegend` | `src/KindLegend.tsx` | Renders the "Legend" list from the style table |
| `STICKY_STYLES` | `src/stickyStyles.ts` | `Record<StickyKind, StickyStyle>` in legend order. `StickyStyle` holds `name`, `fill`, `width`, `height`, and `rotation` in degrees. |
| `STICKY_TEXT_COLOUR` | `src/stickyStyles.ts` | `"#1a1a1a"` |
| `styleForKind(kind)` | `src/stickyStyles.ts` | Returns the style of a kind id. Any other value returns the domain-event style. |
| `connectCanvas(canvasId, url)` | `src/session.ts` | Returns a `CanvasSession`: `doc`, `status`, `onStatus(listener)`, and `destroy()` |
| `ConnectionStatus` | `src/session.ts` | `"connected"` or `"disconnected"` |
