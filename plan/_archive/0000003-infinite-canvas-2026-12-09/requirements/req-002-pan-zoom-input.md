---
title: "Requirement: REQ-002 - Pan and zoom input"
summary: "The drag, wheel, and zoom buttons that move the view of the canvas."
status: "active"
version: "0.3.0"
---
# Requirement: REQ-002 - Pan and zoom input

**Feature:** 0000003-infinite-canvas
**Source:** US-002
**Priority:** must-have

## User Story

As a facilitator, I pan and zoom with a mouse, trackpad, or buttons, so that I reach every part of a large map.

## Functional Requirements
- `StickyScene` applies the view to its world `layer` through the position (x, y) and the scale. The view lives in the browser only and never enters the Yjs document.
- A primary-button drag that starts on empty canvas pans the view with `panBy`.
- A drag that starts on a sticky moves the sticky as before. The sticky pointer-down stops propagation, so the view stays still. The drag still writes once on release.
- A wheel event without Ctrl or Meta pans the view by (-deltaX, -deltaY).
- A wheel event with Ctrl or Meta zooms at the pointer with `zoomAt` by the factor `Math.exp(-deltaY * 0.01)`. A trackpad pinch in Chromium also sets `ctrlKey`.
- The scene calls `preventDefault` on every wheel event, so the page does not scroll or zoom.
- `zoomAt` clamps the scale between `MIN_SCALE` (0.1) and `MAX_SCALE` (4) from REQ-001.
- `CanvasPage` shows a group labelled "Zoom" with the buttons "Zoom out", "Zoom in", and "Reset view".
- "Zoom in" zooms by 1.25 about the centre of the canvas area. "Zoom out" zooms by 1/1.25 about the same point.
- "Reset view" sets the view to `DEFAULT_VIEWPORT`.
- An `<output>` labelled "Zoom level" shows the scale as a rounded percentage, such as "100%". It takes `role="note"`, so the connection status stays the only `status` role on the page.
- "Zoom in" disables at `MAX_SCALE`. "Zoom out" disables at `MIN_SCALE`.
- If PixiJS fails to start, the three zoom buttons stay disabled and the sticky list keeps working.

## Acceptance Criteria
- [ ] AC-1: Buttons and readout
  - Given a canvas at `DEFAULT_VIEWPORT` with the "Zoom level" readout at "100%"
  - When the facilitator presses "Zoom in" twice
  - Then the "Zoom level" readout shows "156%"
  - And pressing "Reset view" returns the readout to "100%"
- [ ] AC-2: Wheel pans and zooms at the pointer
  - Given a view of x 0, y 0, scale 1 and a pointer at screen point (200, 100)
  - When a wheel event with Ctrl set and deltaY -100 arrives at the pointer
  - Then the scale becomes about 2.72 and the "Zoom level" readout shows "272%"
  - And the world point (200, 100) still sits under the pointer
  - And a later wheel event with no modifier, deltaX 30, and deltaY 50 moves the view by (-30, -50)
- [ ] AC-3: Drag on empty canvas pans
  - Given a sticky at (40, 40) and a view of x 0, y 0, scale 1
  - When the facilitator drags from empty canvas at (500, 400) to (560, 430)
  - Then the view moves by (60, 30) and the sticky stays at (40, 40) in the document
  - And a drag that starts on the sticky moves only that sticky and leaves the view unchanged

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: the deltaX and deltaY of wheel events, and the pointer positions of wheel and drag events
- [ ] Allowed character pattern: finite numbers only. The code ignores NaN and infinite values.
- [ ] maximum length: not applicable. The scale clamps to the range 0.1 to 4.
- [ ] Failure behaviour: ignore the event, leave the view unchanged, and still call `preventDefault` on a wheel event
- [ ] Logging policy: raw value not logged
