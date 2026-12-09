---
title: "Interface Contract: Canvas Web"
summary: "The routes, settings, page contract, and modules of the canvas page."
status: "active"
version: "0.1.0"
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
| Text box | label "Sticky text" | Up to 500 characters (`maxLength`) |
| Button | "Add sticky" | Adds a sticky with the text box value, then clears the box |
| List | role `list`, label "Stickies" | One item per sticky, in `listStickies` order |
| Scene | `aria-hidden` | The PixiJS canvas |

Each added sticky takes the next cell of a grid with 8 columns, 180 px wide and 140 px tall.

## Network

`connectCanvas` opens one Hocuspocus provider per page. The document name is the canvas id.

## Modules

| Export | File | Contract |
|--------|------|----------|
| `CanvasPage` | `src/CanvasPage.tsx` | Props `canvasId` and `session`. Renders the page contract. |
| `StickyScene` | `src/StickyScene.tsx` | Prop `stickies`. Draws them with PixiJS and reuses nodes by sticky id. |
| `connectCanvas(canvasId, url)` | `src/session.ts` | Returns a `CanvasSession`: `doc`, `status`, `onStatus(listener)`, and `destroy()` |
| `ConnectionStatus` | `src/session.ts` | `"connected"` or `"disconnected"` |
