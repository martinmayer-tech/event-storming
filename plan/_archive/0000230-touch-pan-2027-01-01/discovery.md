---
title: "Discovery - 0000230-touch-pan"
summary: "Raw discovery-pass findings for two-finger pan and pinch zoom on touch screens."
---
# Discovery - 0000230-touch-pan

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `source in src/ beside plan/_archive/` |
| Git pre-flight | `feat/0000230-touch-pan, cut from origin/main at 729ae218` |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.63.0`. Last archive: `plan/_archive/0000229-invite-username-2027-01-01`. Backlog: none open.
- Repo instructions (`ravintio-overrides/instructions/`): none.
- The human's report, 2027-01-01, on the live server at 0.63.0:

```text
2 finger drag on mobile doesn't move around the board
```

- `listenForPan` in `src/canvas-web/src/StickyScene.tsx` handles each PixiJS pointer alone, like a mouse. A touch pointer reports button 0. For an editor, one finger on empty board starts a marquee, and a second finger starts another one. For a viewer, each finger pans on its own, so two fingers fight. Nothing zooms.
- `.sticky-scene canvas { touch-action: none; }` in `styles.css` turns off browser scrolling and browser zoom on the board. That is right for a canvas, but the app must run the gestures itself.
- A finger on a sticky runs the sticky `pointerdown` handler. For an editor it selects the sticky, starts a drag, and stops the event, so the stage never sees that finger. A frame title and the lane and frame handles do the same.
- A first finger changes the selection at once: a press on empty board clears it, and a press on a sticky selects that sticky.
- `setView(scene, next, true)` defers the cull, the grid, and the labels to the next frame (ADR-0186). The wheel and the drag pan use it.
- `zoomAt` in `viewport.ts` clamps the scale to `MIN_SCALE` 0.1 and `MAX_SCALE` 4 and keeps the point under it fixed.
- PixiJS 8 listens for `pointerdown` on the canvas and for moves on the document. A window listener in the capture phase runs before both.
- The browser specs read the view through the zoom readout and through a later drag of the sticky (`pan-zoom.spec.ts`). No spec sends touch input yet. Playwright's `hasTouch` option and the CDP `Input.dispatchTouchEvent` call run in Chromium only.
- Constraining ADRs: ADR-0186 (deferred cull, pan, and zoom), ADR-0189 (marquee and group selection), ADR-0190 (frames), ADR-0209 (sticky holds).
