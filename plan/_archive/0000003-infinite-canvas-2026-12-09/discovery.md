---
title: "Discovery - 0000003-infinite-canvas"
summary: "Raw discovery-pass findings for the infinite canvas and its performance suites."
---
# Discovery - 0000003-infinite-canvas

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | Two archives in `plan/_archive/`, and `src/` holds four components |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `6e68cdc` after PR #2 merged |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.2.0`
- Prior features (`plan/_archive/`):
  - 0000001-walking-skeleton: two clients share stickies on one canvas.
  - 0000002-eventstorming-stickies: 8 sticky kinds, with edit, move, and delete.
- Constraining ADRs: 0002 PixiJS, 0003 canvas document schema, 0004 workspace and CI, 0006 legend, 0007 sticky kind field.
- Component map: `board-model` defines the schema, `sync-server` owns canvas documents, `canvas-web` renders and edits, and `e2e` holds the Playwright suites.
- Baseline: 48 Vitest cases pass in a clean clone. `plan/current/baseline-failures.md` holds `None.`
- Backlog: 0000012 (origin allowlist) and 0000013 (server-side validation) serve rows 0000005 and 0000006. Both stay in the backlog.

### Current canvas

- `src/canvas-web/src/StickyScene.tsx` draws each sticky as a PixiJS container on one fixed `layer`. The scene has no pan, zoom, or culling.
- Each sticky holds two `Text` objects. At 2,000 stickies the scene draws 4,000 text textures.
- The stage handles drag moves. A pointer-down on a sticky starts the drag, and `layer.toLocal` maps the pointer into scene space.
- `CanvasPage` lists every sticky in the DOM. Pan and zoom do not touch React state.

### North-star targets for this row

- Pan and zoom hold 60 frames per second with 2,000 elements on a MacBook.
- A Playwright suite measures this with real GPU rendering. It runs on a MacBook with one command and writes a report.
- A headless suite runs in CI with software rendering. It fails when frame time or sync latency regresses more than 10% from the stored baseline.

### Environment

- The session container has no GPU. Chromium here renders WebGL through SwiftShader, the software renderer that CI also uses.
- This session has no MacBook. The GPU suite cannot run here on real hardware.
