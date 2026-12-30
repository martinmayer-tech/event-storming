# REQ-003: Server image route

## Acceptance criteria

- AC-1: `GET /api/v1/canvases/{canvasId}/image` returns PNG or SVG from the shared renderer.
- AC-2: the query takes the area, scale, background, include, and largest side options. A bad value gets 400 `invalid-query`.
- AC-3: the route needs a token with access to the canvas, viewers included. It counts as a call and has its own image limit.
- AC-4: the server rasterises with resvg-wasm and the bundled Inter font, with no native module.
