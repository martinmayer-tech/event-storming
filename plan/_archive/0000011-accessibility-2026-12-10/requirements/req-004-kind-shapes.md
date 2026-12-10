---
title: "Requirement: REQ-004 - Kind shapes"
summary: "Each sticky kind gets one outline shape that the scene draws at every zoom and the legend draws beside each name."
status: "active"
version: "0.11.0"
---
# Requirement: REQ-004 - Kind shapes

**Feature:** 0000011-accessibility
**Source:** US-004
**Priority:** must-have

## User Story

As a person who cannot tell the colours apart, I tell each sticky kind by its shape at any zoom.

## Functional Requirements
- Components: canvas-web for the style table, the scene, and the legend. e2e for the frame-time gate.
- `STICKY_STYLES` gains an `outline` per kind, one of `rectangle`, `arrow`, `cut-top`, `rounded`, or `hexagon`.
  - Domain event: `rectangle`, 160 by 100.
  - Command: `arrow`, 160 by 100, a rectangle with a point on its right edge.
  - Read model: `cut-top`, 160 by 100, a rectangle with both top corners cut.
  - Policy: `rounded`, 220 by 100, a rectangle with rounded corners.
  - External system: `hexagon`, 220 by 100, with both side edges pointed.
  - Actor (100 by 80), aggregate (220 by 160), and hotspot (120 by 120) take `rectangle` and keep their size.
  - Hotspot keeps its 45 degree turn, so it shows as a diamond.
- No two kinds share both outline and size.
- A pure function `outlinePoints(style)` returns the polygon of each outline in sticky pixels. The scene and the legend both read it.
- The scene draws each outline as one `Graphics` path, at every zoom.
  - Shape culling stays as it is. Labels still hide below 50% zoom (ADR-0008).
- `KindLegend` draws the same outline as a small SVG swatch beside each name, at one tenth of the sticky size.
- The CI frame time stays within 10% of the stored baseline in `src/e2e/perf/baseline/ci-baseline.json` (ADR-0009).
- Test: Vitest unit tests in `src/canvas-web/test/sticky-styles.test.ts` and `src/canvas-web/test/palette-legend.test.tsx`. The CI performance gate in `src/e2e/perf/ci.perf.ts` checks the frame time.

## Acceptance Criteria
- [ ] AC-1: Every kind has its own outline and size
  - Given `STICKY_STYLES` with all 8 kinds
  - When the test lists each kind's `outline`, `width`, and `height`
  - Then the 8 triples hold 8 distinct values
  - And domain event reads `rectangle`, command `arrow`, read model `cut-top`, policy `rounded`, and external system `hexagon`
- [ ] AC-2: The legend draws each outline
  - Given the legend at Software Design with all 8 kinds
  - When the test reads each legend item
  - Then each item holds one swatch whose shape matches `outlinePoints` for its kind, and its kind name as text
- [ ] AC-3: Outlines keep the frame time
  - Given the CI performance suite at 2,000 stickies with all 8 kinds, at 25% zoom
  - When the suite records frame time with the outlines drawn
  - Then the frame time stays within 10% of the stored CI baseline

## Dependencies
- ADR-0002: PixiJS draws the canvas
- ADR-0006: the sticky colour and size table
- ADR-0008: label culling below 50% zoom
- ADR-0009: the performance suites and the frame-time baseline
- ADR-0025: keyboard access and kind shapes
