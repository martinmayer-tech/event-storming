---
title: "Requirement: REQ-001 - Viewport model"
summary: "A pure module that maps screen points to canvas points at any pan and zoom."
status: "active"
version: "0.3.0"
---
# Requirement: REQ-001 - Viewport model

**Feature:** 0000003-infinite-canvas
**Source:** US-001
**Priority:** must-have

## User Story

As a developer, I map screen points to canvas points at any pan and zoom, so that tools place stickies correctly.

## Functional Requirements
- The module `src/canvas-web/src/viewport.ts` imports no PixiJS and no DOM API. Vitest tests cover it.
- `type Viewport = { x: number; y: number; scale: number }`. A canvas point p shows at the screen point (p.x * scale + x, p.y * scale + y).
- The module exports `MIN_SCALE = 0.1`, `MAX_SCALE = 4`, and `DEFAULT_VIEWPORT = { x: 0, y: 0, scale: 1 }`.
- `screenToWorld(view, point)` and `worldToScreen(view, point)` convert in each direction. The two functions invert each other.
- `panBy(view, dx, dy)` moves the view by screen pixels.
- `zoomAt(view, screenPoint, factor)` multiplies the scale by the factor and clamps it to `MIN_SCALE` and `MAX_SCALE`. The canvas point under `screenPoint` stays fixed.
- `visibleRect(view, width, height)` returns the canvas-space rectangle `{ x, y, width, height }` that the screen shows.
- Every function returns a new object and never mutates its input.
- Every function throws a `RangeError` for a non-finite input.
- A sticky drag in `StickyScene` converts each pointer position through the layer transform. A drag at any zoom lands the sticky at the canvas point under the pointer.

## Acceptance Criteria
- [ ] AC-1: Zoom keeps the point under the pointer
  - Given the default view
  - When `zoomAt` runs at the screen point (400, 300) with factor 2
  - Then the scale becomes 2
  - And `screenToWorld` of (400, 300) on the new view returns (400, 300)
  - And `visibleRect` for an 800 by 600 screen returns `{ x: 200, y: 150, width: 400, height: 300 }`
- [ ] AC-2: Pan, clamp, and reject bad input
  - Given the view `{ x: 0, y: 0, scale: 1 }`
  - When `panBy` runs with dx 50 and dy -20, and `zoomAt` runs with factor 100
  - Then the pan returns `{ x: 50, y: -20, scale: 1 }` and the original view stays unchanged
  - And the zoom returns a scale of 4
  - And `screenToWorld` with an `x` of `NaN` throws a `RangeError`
- [ ] AC-3: A drag at zoom lands under the pointer
  - Given a sticky at (100, 100) and the view `{ x: 50, y: 20, scale: 2 }`
  - When a drag in `StickyScene` ends with the pointer at the screen point (450, 220)
  - Then the sticky sits at the canvas point (200, 100)
  - And one update records that position

## Dependencies
- 0000002-eventstorming-stickies: `StickyScene` and the sticky drag handler
- REQ-002 and REQ-003 depend on this requirement

## Input Validation

- [ ] Input source: the `view`, `point`, `screenPoint`, `factor`, `dx`, `dy`, `width`, and `height` arguments of the viewport functions
- [ ] Allowed character pattern: finite numbers only. `NaN` and `Infinity` count as invalid.
- [ ] maximum length: not applicable. The module accepts numbers only, and `zoomAt` clamps the scale to 0.1 through 4.
- [ ] Failure behaviour: throw a `RangeError` and return no result
- [ ] Logging policy: raw value not logged
