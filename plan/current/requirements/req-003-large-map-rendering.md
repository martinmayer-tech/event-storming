---
title: "Requirement: REQ-003 - Large-map rendering"
summary: "Culling, level of detail, and optional frame timing for the PixiJS scene."
status: "active"
version: "0.3.0"
---
# Requirement: REQ-003 - Large-map rendering

**Feature:** 0000003-infinite-canvas
**Source:** US-003
**Priority:** must-have

## User Story

As a facilitator, I move around a map of 2,000 stickies, so that the motion stays smooth.

## Functional Requirements
- The pure helper `src/canvas-web/src/sceneCulling.ts` imports nothing from PixiJS. It exports `isVisible(rect, bounds, scale)`, `labelsVisible(scale)`, and `CULL_MARGIN`.
- `isVisible` takes the canvas-space bounding box of a sticky and the `visibleRect(view, width, height)` of `viewport.ts` from REQ-001. It returns true when the two overlap.
- `isVisible` widens the visible rectangle by `CULL_MARGIN`, 100 screen pixels. It divides the margin by the `scale` argument, so the margin covers 100 pixels at every zoom.
- `StickyScene` sets `visible = false` on each sticky node outside the widened rectangle. It runs this check after every view change and every document change.
- `sceneCulling.ts` exports `LABEL_MIN_SCALE = 0.5`. Below this scale the scene hides both text labels of every sticky and draws the shape only. At or above it, the scene shows both labels again.
- Shapes keep their kind colour and size at every zoom. The Hotspot keeps its diamond outline. Colour never serves as the only cue, even without labels.
- The URL flag `?perf=1` turns on frame timing. With it, `StickyScene` records the render time of each frame with `performance.measure("canvas-render", ...)`. Without it, the scene records no entry.
- The performance suites of REQ-004 and REQ-005 read the `canvas-render` entries. The frame-rate and regression targets belong to those requirements.
- Vitest covers the pure helper and, where practical, the scene.

## Acceptance Criteria
- [ ] AC-1: Culling hides far stickies
  - Given a canvas area of 1280 by 800 pixels at the default view, with a sticky of 160 by 100 at canvas (5000, 5000)
  - When the scene draws the sticky
  - Then `isVisible` returns false and the node has `visible = false`
  - And after the view pans so that (5000, 5000) sits in the area, `isVisible` returns true and the node has `visible = true`
- [ ] AC-2: Labels follow the zoom level
  - Given a sticky inside the view with its text label and its kind label
  - When the scale reads 0.49
  - Then both labels hide and the shape keeps its kind colour and size
  - And at scales 0.5 and 1 both labels show
- [ ] AC-3: Frame timing needs the flag
  - Given the page loads with `?perf=1` and the scene draws 10 frames
  - When the test reads `performance.getEntriesByName("canvas-render")`
  - Then it finds at least one entry
  - And a page load without `?perf=1` leaves the list empty

## Dependencies
- REQ-001, REQ-002

## Input Validation

- [ ] Input source: the `perf` query parameter of the page URL
- [ ] Allowed character pattern: the exact value `1` turns timing on. Any other value leaves it off.
- [ ] maximum length: 1 character. The code compares the value and never stores it.
- [ ] Failure behaviour: a missing or unknown value leaves timing off and the scene draws as normal
- [ ] Logging policy: raw value not logged
