# Dependency Graph

> This doc shows how the components depend on each other. Its manifest in `docs/manifest/` fixes its scope.

## Component graph

```mermaid
flowchart LR
    W[canvas-web] -->|imports| M[board-model]
    W -->|WebSocket, Yjs protocol| S[sync-server]
    S -->|package dependency| M
    E[e2e suite] -->|starts and drives| W
    E -->|starts| S
```

## Edges

| From | To | Kind | Detail |
|------|----|------|--------|
| `canvas-web` | `board-model` | import | Calls `addSticky`, `listStickies`, `updateSticky`, `deleteSticky`, and `isStickyKind`. Reads `STICKY_KINDS`, `DEFAULT_STICKY_KIND`, `MAX_STICKY_TEXT_LENGTH`, and the `Sticky`, `StickyKind`, and `StickyPatch` types. |
| `canvas-web` | `sync-server` | network | Opens a Hocuspocus WebSocket per canvas id |
| `sync-server` | `board-model` | package | Declares the package. Only the integration tests import it. |
| `e2e` | `sync-server`, `canvas-web` | process | Playwright starts both and drives two browsers |

No component depends on `canvas-web`. The graph holds no cycles.

## External packages

| Component | Runtime packages |
|-----------|------------------|
| `board-model` | `yjs` |
| `sync-server` | `@hocuspocus/server`, `yjs`, `y-protocols`, `tsx` |
| `canvas-web` | `react`, `react-dom`, `pixi.js`, `@hocuspocus/provider`, `yjs` |
