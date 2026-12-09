---
title: "ADR 0008: Local viewport and culling"
summary: "Each browser keeps its own pan and zoom. The scene hides stickies outside the view and drops text below 50% zoom."
status: "proposed"
component: "canvas-web"
version: "0.3.0"
---
# ADR-0008 - Local viewport and culling

**Feature:** 0000003-infinite-canvas
**Component:** canvas-web
**Decided by:** agent
**Date:** 2026-12-09T03:24:30Z

## Context

The canvas has a fixed size, so a map larger than the window is out of reach. The north star asks for pan and zoom at 60 fps with 2,000 elements on a MacBook. Each sticky draws a shape and two text objects in PixiJS (ADR-0002).

## Decision

- A pure module, `src/canvas-web/src/viewport.ts`, holds the view as `{ x, y, scale }`. The scene applies it to the world layer.
- Zoom runs from 10% to 400%. A zoom keeps the canvas point under the pointer fixed.
- The view stays in the browser. It never enters the Yjs document, so each collaborator moves on their own.
- The scene hides each sticky outside the view, plus a margin of 100 screen pixels.
- Below 50% zoom the scene hides the text labels. Shapes keep their colour and size, and the Hotspot keeps its diamond.
- With `?perf=1` in the URL, the scene records each render as a `canvas-render` performance measure. Without the flag it records nothing.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Shared view in the Yjs document | Everyone sees the same area | One person's scroll moves everyone | Collaborators work on different parts of a map |
| `pixi-viewport` library | Ready-made pan, zoom, and inertia | A new dependency with its own event model | The pure module is small, and Vitest covers it with no canvas |
| Bitmap fonts for all text | Cheaper text at any zoom | A font atlas to build and ship | Hidden labels at low zoom remove most text cost first |
| No culling | No visibility bookkeeping | Every sticky draws at every frame | 2,000 stickies would draw at every frame |

## Affected Components

| Component | Impact |
|-----------|--------|
| canvas-web | Adds the viewport, input handling, zoom controls, culling, and level of detail |
| e2e | Reads the `canvas-render` measures in the performance suites |

## Consequences

**Positive:**
- The viewport maths has unit tests with no PixiJS or DOM.
- Draw cost follows the stickies in view, not the size of the map.

**Negative:**
- A collaborator cannot follow another person's view yet.
- Text vanishes below 50% zoom, so a reader must zoom in to read.

**Risks:**
- Culling bookkeeping may cost more than it saves on a small map. The performance suites measure it.

## Related ADRs

- ADR-0002 - depends-on
- ADR-0003 - related-to
- ADR-0009 - related-to
