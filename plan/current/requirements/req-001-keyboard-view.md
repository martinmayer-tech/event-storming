---
title: "Requirement: REQ-001 - Keyboard view"
summary: "A focusable region named Canvas view wraps the Pixi canvas, and keys pan and zoom the view while it holds focus."
status: "active"
version: "0.11.0"
---
# Requirement: REQ-001 - Keyboard view

**Feature:** 0000011-accessibility
**Source:** US-001
**Priority:** must-have

## User Story

As a keyboard user, I pan and zoom the canvas view with keys, so that I reach every part of the map.

## Functional Requirements
- Components: canvas-web for the region and its keys. e2e for the keyboard spec in REQ-005.
- `StickyScene` wraps the Pixi canvas in an element with `role="region"`, `tabIndex={0}`, and the accessible name "Canvas view".
  - The canvas element itself keeps `aria-hidden="true"`.
  - The region shows the global `:focus-visible` outline of 3 px.
- With the region focused, the arrow keys pan the view through `panBy` in `viewport.ts`.
  - A plain arrow key moves the view 50 screen pixels. Shift with an arrow key moves it 200.
  - ArrowRight shows the area to the right, so the view offset `x` falls by the step. The other arrows follow the same rule.
- With the region focused, "+" or "=" zooms in by the zoom button step of 1.25. "-" zooms out by 1 / 1.25. "0" resets the view to 100%.
  - The keys call the same `SceneControls` as the zoom buttons, so the "Zoom level" readout follows.
- The region handles a key only while it holds focus. It calls `preventDefault` on the keys it handles, so the page does not scroll.
- The scene exposes `panBy(dx, dy)` on `SceneControls`, next to `zoomBy` and `reset`.
- Test: Vitest unit tests in `src/canvas-web/test/canvas-view-keys.test.tsx` and `src/canvas-web/test/viewport.test.ts`. The Playwright keyboard spec `src/e2e/tests/keyboard.spec.ts` covers the region end to end.

## Acceptance Criteria
- [ ] AC-1: Arrow keys pan the focused view
  - Given a canvas at view (0, 0) and scale 1, with the "Canvas view" region focused
  - When the person presses ArrowRight, then Shift+ArrowDown
  - Then the view reads (-50, 0) after the first key and (-50, -200) after the second
  - And the window scroll position stays at its value before the keys
- [ ] AC-2: Zoom keys match the zoom buttons
  - Given a canvas at 100% with the "Canvas view" region focused
  - When the person presses "+", then "=", then "-", then "0"
  - Then the "Zoom level" readout reads "125%", "156%", "125%", and "100%" in turn
- [ ] AC-3: The keys act only on the focused region
  - Given a canvas at view (0, 0) and 100%, with focus on the "Add sticky" button
  - When the person presses ArrowRight and "+"
  - Then the view stays at (0, 0) and the readout stays "100%"
  - And Tab reaches the region, which has the accessible name "Canvas view" and a visible focus outline

## Dependencies
- ADR-0008: the local viewport, and `panBy`, `zoomAt`, and `centreOn`
- 0000003-infinite-canvas: the zoom buttons and the zoom step
- ADR-0025: keyboard access and kind shapes
