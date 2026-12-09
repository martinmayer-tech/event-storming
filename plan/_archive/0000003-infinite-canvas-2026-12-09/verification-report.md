---
title: "Verification Report - 0000003-infinite-canvas"
summary: "Each acceptance criterion, verified by running the software."
---
# Verification Report - 0000003-infinite-canvas

## What ran

- `pnpm --filter @event-storming/sync-server start` started the sync server on port 1234.
- Vite served `canvas-web` on `http://127.0.0.1:5173`.
- A `tsx` script called the `viewport.ts` functions with the numbers of REQ-001.
- Three Playwright scripts drove Chromium at a 1280 by 1000 viewport and a device scale factor of 1. They clicked buttons, dragged with the mouse, sent wheel events, read the edit form, and took screenshots.
- A `tsx` script ran `seedCanvas` for 2,000 stickies against the running server while a browser page held the canvas.
- `xvfb-run -a pnpm perf:gpu` ran the GPU suite on its own ports.
- A `tsx` script called `compareToBaseline` with the numbers of REQ-005 AC-1.
- `pnpm perf:ci` ran once with the committed baseline.
- `PERF_UPDATE_BASELINE=1 pnpm perf:ci` ran with the baseline moved to a scratch copy. The agent then restored the committed file byte for byte with `cp`.
- The agent stopped the sync server and Vite afterwards.

## Results

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 zoom keeps the pointer point | `tsx` script | verified | `zoomAt` at (400, 300) with factor 2 gave scale 2. `screenToWorld` returned (400, 300). `visibleRect` for 800 by 600 gave `{ x: 200, y: 150, width: 400, height: 300 }`. |
| REQ-001 AC-2 pan, clamp, reject | `tsx` script | verified | `panBy` gave `{ x: 50, y: -20, scale: 1 }` and left the input equal to its JSON copy. `zoomAt` with factor 100 gave scale 4. `screenToWorld` with `NaN` threw a `RangeError`. |
| REQ-001 AC-3 drag at zoom lands under the pointer | Browser drag | verified | Ctrl+wheel set the view to 200%, then a wheel pan of (50, 20) matched the AC view. The agent grabbed a sticky at (100, 100) by 5 canvas pixels inside its corner and dragged the pointer to screen (460, 230). The edit form then read X 199.99999790218595 and Y 100. The pointer sat at canvas (205, 105) minus the 5 pixel grab offset. |
| REQ-002 AC-1 buttons and readout | Browser click-through | verified | The readout started at "100%". Two "Zoom in" clicks gave "156%". "Reset view" gave "100%". |
| REQ-002 AC-1 limits | Browser click-through | verified | "Zoom in" clicks stopped at "400%" with "Zoom in" disabled. "Zoom out" clicks stopped at "10%" with "Zoom out" disabled. |
| REQ-002 AC-2 wheel pans and zooms at the pointer | Browser wheel and drag | verified | Ctrl+wheel with deltaY -100 at (200, 100) gave "272%". The agent then grabbed the sticky at the screen point of canvas (200, 110) and dragged by (10, 5) canvas pixels. The form read (110, 105) to within 0.00001. A plain wheel of (30, 50) moved a sticky from (100, 100) to screen (70, 50). A drag from there by (20, 10) gave (120, 110). |
| REQ-002 AC-3 drag on empty canvas pans | Browser drag | verified | A drag from (500, 400) to (560, 430) left the sticky at (40, 40) in the form. The agent grabbed it at the shifted screen spot and dragged by (40, 20). The form read (80, 60). |
| REQ-002 AC-3 drag on a sticky leaves the view | Browser drag | verified | After that sticky drag, a grab at the screen spot that the pan of (60, 30) predicts still hit the sticky. A further drag by 10 pixels gave (90, 60). |
| REQ-003 AC-1 culling hides far stickies | Browser screenshots | verified | A sticky at X 5000, Y 5000 did not draw at the default view. The screenshot showed only the near sticky. After 49 wheel pans of (100, 100) the far sticky drew at screen (100, 100). |
| REQ-003 AC-2 labels follow the zoom | Browser screenshots | verified | At 49% all 8 kinds drew with their colour and size and with no labels. The Hotspot drew as a diamond. At 51% both labels showed on every sticky and at 100% as well. |
| REQ-003 AC-3 frame timing needs the flag | Browser, `performance.getEntriesByName` | verified | With `?perf=1`, the list held 1 entry at load and 67 entries after wheel pans. Without the flag, it held 0 entries at load and 0 after a zoom and a pan. With `?perf=2` it held 0 entries. |
| REQ-004 AC-1 seed writes 2,000 stickies | `seedCanvas` against the live server | verified | A page on a new canvas listed 0 stickies. `seedCanvas` resolved in 192 ms. The page then listed 2,000 stickies, 250 of each of the 8 kinds. A second page listed 2,000. |
| REQ-004 AC-2 one command writes the report | `xvfb-run -a pnpm perf:gpu` | verified | Both `gpu-report.json` and `gpu-report.md` existed. Each held the renderer string and a FAIL line. The command exited 1 on the software renderer llvmpipe. Details follow below. |
| REQ-004 AC-3 MacBook holds 60 fps | None | not-verifiable | This session has no MacBook and no GPU. The renderer was llvmpipe, which the report marks as not valid for the GPU target. |
| REQ-005 AC-1 gate passes at 1.10x, fails at 1.11x | `tsx` script | verified | Baseline 50 and 100. Frame time 55 gave ratio 1.1000 pass and 55.5 gave 1.1100 fail. Sync 110 passed and 111 failed. At 0.8x both passed. Sync 3.0 to 3.5 passed and 3.0 to 4.2 failed. |
| REQ-005 AC-2 run writes reports and exits 0 | `pnpm perf:ci` | verified | Exit code 0 after 2 m 45 s. Frame time ratio 0.979 and sync latency ratio 0.838. Both passed. `ci-report.json` and `ci-report.md` listed both metrics with baseline, ratio, and result. |
| REQ-005 AC-3 update flag writes the baseline | `PERF_UPDATE_BASELINE=1 pnpm perf:ci` | verified | With no baseline file, the run exited 0 and the report said "BASELINE UPDATED: comparison skipped". The new file held `frameTimeMs`, `syncLatencyMs`, `recordedAt`, `renderer`, and `commit`. |

## GPU report on the software renderer

The renderer string read `ANGLE (Mesa, llvmpipe (LLVM 20.1.2 256 bits), OpenGL 4.5)`. The report said "software renderer: result not valid for the GPU target".

| Phase | Mean fps | Interval median (ms) | Interval p95 (ms) | Render median (ms) | Render p95 (ms) |
|-------|----------|----------------------|-------------------|--------------------|-----------------|
| pan-100 | 60.0 | 16.70 | 16.80 | 0.20 | 4.30 |
| zoom-sweep | 60.0 | 16.70 | 16.70 | 0.10 | 3.50 |
| pan-25 | 60.0 | 16.70 | 16.80 | 0.10 | 2.40 |

These numbers do not count towards AC-3. They show that the suite runs end to end.

## Extra observations

- The agent restored the committed baseline with `cp` and confirmed that `git diff --quiet src/e2e/perf/baseline/ci-baseline.json` exits 0. `cmp` found the restored file identical to the moved copy.
- The `perf:ci` report prints a line "Calibration (information only)" with about 120 ms. REQ-005 says the suite records no calibration workload. The value divides nothing, but the requirement and the report disagree.
- A pan on the 2,000 sticky page in the software renderer ran at 16.7 ms median frame interval. Render time had a 0.20 ms median and a 4.30 ms p95.
- 100 Playwright wheel events with a 16 ms pause took 6.5 s on that page. The frame rate stayed at 60 fps, so the delay came from the test driver and not from the canvas.
- The first 50% zoom attempt by Ctrl+wheel landed at 0.4999 and showed no labels. The readout rounds to "50%" while the scale stays under `LABEL_MIN_SCALE`. The 51% check and the 49% check both behaved as specified.
- The page kept the status "Connected" through every step.
