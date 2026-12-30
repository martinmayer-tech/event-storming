---
title: "ADR 0203: Board images from one shared renderer"
summary: "The app and the server draw a board image with one SVG renderer in board-model. The app rasterises in the browser, and the server rasterises with resvg in WebAssembly."
status: "accepted"
component: "board-model"
version: "0.1.0"
---
# ADR-0203 - Board images from one shared renderer

**Decided by:** agent. The human set the twentieth goal on 2026-12-30: clear the full backlog. The agent chose the design.
**Date:** 2026-12-30

## Context

People wanted to save a board as a picture for a report or a chat. Agents wanted to see the board, since a text summary hides overlaps and gaps. The board draws with PixiJS in WebGL, which no server runs. Two renderers would drift apart, so an agent would see a board that differs from the one people see.

## Decision

### One renderer

- `@event-storming/board-model/image` builds the board as an SVG file with no DOM. Node and the browser both run it.
- It draws the layers in the board's order: background, grid, lanes, frames, pivotal lines, shadows, connectors, and stickies.
- The sticky styles, the text fit rule, and the connector and author row look move from the app into board-model. The app re-exports them, so the scene and the image read one copy.
- The caller passes the text measure. The app measures with its own canvas font, and the server measures with Inter.
- An area is the whole board, the current view, the selected stickies, one frame, or one lane. The image adds a 40 px margin, and a lane gutter when lanes draw.

### In the app

- **Export image** in the board menu opens a dialog. It offers PNG or SVG, the area, the scale (1x, 2x, or 4x), the background, and the parts to include.
- A PNG draws in strips of at most 4,000,000 pixels through an `<img>` of each strip's SVG. The rows stream through `CompressionStream`, and board-model writes the file. A large board never needs one huge canvas.
- The app refuses a picture past 16,384 pixels a side or 64 megapixels, and says how to shrink it.
- The PNG holds the board name, the export time, and the program name as text chunks.

### On the server

- `GET /api/v1/canvases/{canvasId}/image` answers a PNG or an SVG for any member or token. A PNG stays within 4,096 pixels on its longest side.
- Each caller gets 10 images a minute, since a render costs far more than a read.
- `@resvg/resvg-wasm` turns the SVG into a PNG with the bundled Inter fonts.
- The MCP tool `get_board_image` calls the route and returns an image item. Its default longest side is 1,568 pixels, which fits a model's image input with no resize.

### Dependencies

| Package | Version | Licence | Why |
|---------|---------|---------|-----|
| `@resvg/resvg-wasm` | 2.6.2 | MPL-2.0 | SVG to PNG in WebAssembly, with no native module and no install step |
| `@expo-google-fonts/inter` | 0.4.3 | MIT, and OFL-1.1 for the font files | The Inter TTF files for server text, with no dependencies |

MPL-2.0 is a file-level licence. It asks only that changes to its own files stay open, and the app uses the package unchanged. Neither licence restricts a production build.

`pnpm audit` found no high or critical advisory. It found 1 low advisory in `hono` through `@modelcontextprotocol/sdk`, and 1 moderate advisory in `minimatch` through `eslint`, a development tool. Main shows both, so this change adds none.

## Alternatives

- Two renderers, PixiJS in the app and SVG on the server, would keep the scene untouched. They would drift, and an agent would see a different board.
- A headless browser on the server would reuse the PixiJS scene. It adds a large native install and seconds per render.
- `@resvg/resvg-js` renders faster. It ships a native module per platform, and a pure WebAssembly build works.
- `canvas` or `sharp` would rasterise too. Both need native libraries.
- One canvas for the whole PNG would need no strips. Browsers refuse a canvas past about 16,384 pixels a side or 268 megapixels, and many fail much sooner.

## Consequences

- An exported image and an agent's image look like the board, with its dashed pivotal lines, fitted text, and turned diamond text.
- A style change in board-model reaches the scene and both image paths at once.
- The server text uses Inter, while the app uses the system font. Line breaks can differ a little between them.
- The sync server installs about 10 MB more: 2.5 MB of WebAssembly and 7.6 MB of Inter files. It loads three weights.
