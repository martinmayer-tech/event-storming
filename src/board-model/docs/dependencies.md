---
title: "Dependencies: Board Model"
summary: "What the board model depends on and what depends on it."
status: "active"
version: "0.7.0"
---
# Dependencies - Board Model

**Component:** board-model

## Upstream

| Dependency | Kind | Use |
|------------|------|-----|
| `yjs` | npm runtime | `Y.Doc` and `Y.Map` for the canvas document |
| `crypto.randomUUID` | platform global | Sticky ids in Node.js 22 and in browsers |

Board Model depends on no other component.

## Downstream

| Component | Kind | Use |
|-----------|------|-----|
| `canvas-web` | runtime import | Adds and lists stickies, reads `MAX_STICKY_TEXT_LENGTH` |
| `sync-server` | runtime import | The update check runs `checkChangedStickies`. The REST routes run `parseStickyInput`, `parseStickyPatch`, the sticky operations, and the canvas JSON functions. The event stream runs `listStickies`. |

See `docs/dependency-graph.md` for the full graph.
