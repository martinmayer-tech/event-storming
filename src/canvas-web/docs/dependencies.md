---
title: "Dependencies: Canvas Web"
summary: "What the canvas page depends on and what depends on it."
status: "active"
version: "0.1.0"
---
# Dependencies - Canvas Web

**Component:** canvas-web

## Upstream

| Dependency | Kind | Use |
|------------|------|-----|
| `board-model` | workspace import | `addSticky`, `listStickies`, `updateSticky`, `deleteSticky`, `isStickyKind`, `STICKY_KINDS`, `DEFAULT_STICKY_KIND`, `MAX_STICKY_TEXT_LENGTH`, and the `Sticky`, `StickyKind`, and `StickyPatch` types |
| `sync-server` | network | Hocuspocus WebSocket per canvas |
| `@hocuspocus/provider` | npm runtime | Client side of the sync protocol |
| `yjs` | npm runtime | The local canvas document |
| `react`, `react-dom` | npm runtime | Page and controls |
| `pixi.js` | npm runtime | WebGL scene for the stickies |
| `nginx` | container image | Serves the built page on port 5173 |

## Downstream

| Consumer | Kind | Use |
|----------|------|-----|
| `src/e2e` | process | Playwright starts the Vite dev server and drives two browsers |

No component depends on Canvas Web. See `docs/dependency-graph.md` for the full graph.
