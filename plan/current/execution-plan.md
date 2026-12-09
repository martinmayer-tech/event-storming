# Execution Plan - Infinite canvas and performance

**Feature:** 0000003-infinite-canvas
**Version:** 0.3.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-viewport-model.md](requirements/req-001-viewport-model.md) | Pure viewport maths in `canvas-web` |
| [req-002-pan-zoom-input.md](requirements/req-002-pan-zoom-input.md) | Pan and zoom by pointer, wheel, and buttons |
| [req-003-large-map-rendering.md](requirements/req-003-large-map-rendering.md) | Culling, level of detail, and `canvas-render` measures |
| [req-004-gpu-perf-suite.md](requirements/req-004-gpu-perf-suite.md) | Seed script, shared scenario, and the GPU suite |
| [req-005-ci-perf-gate.md](requirements/req-005-ci-perf-gate.md) | CI suite, baseline, gate, and CI job |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | Pan and zoom with 2,000 stickies on a MacBook | Mean 58 fps or more, p95 frame interval 20 ms or less, in each phase | `pnpm perf:gpu`, REQ-004 AC-3 |
| NFR-002 | Performance | CI regression gate | `frameTimeMs` and `syncLatencyMs` within 110% of the baseline, unless the rise is within the noise floor | `pnpm perf:ci`, REQ-005 |
| NFR-003 | Accessibility | Zoom works from the keyboard | Three labelled buttons and a "Zoom level" readout | Unit test REQ-002 AC-1 |
| NFR-004 | Accessibility | Colour is never the only cue at low zoom | Shapes keep their size, and the Hotspot keeps its diamond | Unit test REQ-003 AC-2 |

## API Summary

No endpoint changes. The run adds no OpenAPI spec.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| WS | / | Hocuspocus sync, unchanged | 0000001-walking-skeleton |

## Data Model Summary

No schema change. The view stays in the browser (ADR-0008). The baseline file belongs to `e2e` (ADR-0009).

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Canvas document | sync-server | canvas id | holds stickies |
| View | canvas-web | x, y, scale | one per browser tab |
| Performance baseline | e2e | frameTimeMs, syncLatencyMs, recordedAt, renderer, commit | read by the CI suite |

## Component Interactions

```mermaid
flowchart LR
    W[canvas-web] -->|WebSocket, Yjs| S[sync-server]
    P[e2e seed script] -->|Hocuspocus provider| S
    E[e2e performance suites] -->|Playwright| W
    E -->|reads canvas-render measures| W
```

## Build notes

- Both performance configs serve a production build with `vite build` and `vite preview`, not the dev server.
- They use sync port 1240 and page port 5180, so they never clash with `pnpm test:e2e` on 1234 and 5173.
- The scene owns the view. A pan updates the PixiJS layer, never React state. Only the zoom readout re-renders, and only when the scale changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change: `StickyScene` gains view handling and new props | `src/canvas-web/test/canvas-page.test.tsx`, `palette-legend.test.tsx`, and `edit-move-delete.test.tsx` mock or render `StickyScene` | U3 |
| Public interface change: the drag converts through the layer transform | `src/canvas-web/test/drag-handler.test.ts` (the handler stays pure, so no edit) | U1 |
| Output change: the page gains a "Zoom" group with three buttons and a readout | `src/canvas-web/test/canvas-page.test.tsx` queries buttons by name. "Add sticky" stays unique. | U3 |
| Output change: none for the sticky list | `src/e2e/tests/shared-changes.spec.ts` drag test grabs (60, 60) at the default view. A new canvas keeps the default view. | U3 |
| New test file | `src/canvas-web/vite.config.ts` includes `test/**/*.test.ts` and `test/**/*.test.tsx` | U1, U3 |
| New test file | `src/e2e/playwright.config.ts` uses `testDir: "tests"`. The perf configs use `testDir: "perf"`, so `pnpm test:e2e` skips them. | U3, U4 |
| New test file | The e2e package gains a Vitest config for `perf/**/*.test.ts`. The root `pnpm test` runs it. | U2 |
| Workflow job or step edit | `.github/workflows/ci.yml` gains the "Performance gate" job. `ravintio.yml` names no CI job. | U4 |
| Path move | none found | none |
| Hook change | none found | none |

## Branch-point reads

Base branch `origin/main`.

| File | Commit read | Unit |
|------|-------------|------|
| src/canvas-web/src/viewport.ts | new | U1 |
| src/canvas-web/test/viewport.test.ts | new | U1 |
| src/e2e/package.json | 88ba374 | U2 |
| src/e2e/tsconfig.json | 88ba374 | U2 |
| src/e2e/vitest.config.ts | new | U2 |
| src/e2e/perf/seed.ts | new | U2 |
| src/e2e/perf/seed.test.ts | new | U2 |
| src/e2e/perf/gate.ts | new | U2 |
| src/e2e/perf/gate.test.ts | new | U2 |
| package.json | 88ba374 | U2 |
| pnpm-lock.yaml | 88ba374 | U2 |
| .gitignore | 88ba374 | U2 |
| src/canvas-web/src/StickyScene.tsx | 6e68cdc | U3 |
| src/canvas-web/src/CanvasPage.tsx | 6e68cdc | U3 |
| src/canvas-web/src/styles.css | 6e68cdc | U3 |
| src/canvas-web/src/sceneCulling.ts | new | U3 |
| src/canvas-web/src/ZoomControls.tsx | new | U3 |
| src/canvas-web/test/scene-culling.test.ts | new | U3 |
| src/canvas-web/test/zoom-controls.test.tsx | new | U3 |
| src/canvas-web/test/canvas-page.test.tsx | 6e68cdc | U3 |
| src/e2e/tests/pan-zoom.spec.ts | new | U3 |
| src/e2e/perf/scenario.ts | new | U4 |
| src/e2e/perf/gpu.config.ts | new | U4 |
| src/e2e/perf/gpu.perf.ts | new | U4 |
| src/e2e/perf/ci.config.ts | new | U4 |
| src/e2e/perf/ci.perf.ts | new | U4 |
| src/e2e/perf/report.ts | new | U4 |
| src/e2e/perf/baseline/ci-baseline.json | new | U4 |
| .github/workflows/ci.yml | 88ba374 | U4 |

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/viewport.ts`, `src/canvas-web/test/viewport.test.ts` | 1 | none | none |
| U2 | none | `src/e2e/package.json`, `src/e2e/tsconfig.json`, `src/e2e/vitest.config.ts`, `src/e2e/perf/seed.ts`, `src/e2e/perf/seed.test.ts`, `src/e2e/perf/gate.ts`, `src/e2e/perf/gate.test.ts`, `package.json`, `pnpm-lock.yaml`, `.gitignore` | 1 | none | lock:pnpm-lock.yaml |
| U3 | U1 | `src/canvas-web/src/StickyScene.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/src/sceneCulling.ts`, `src/canvas-web/src/ZoomControls.tsx`, `src/canvas-web/test/scene-culling.test.ts`, `src/canvas-web/test/zoom-controls.test.tsx`, `src/canvas-web/test/canvas-page.test.tsx`, `src/e2e/tests/pan-zoom.spec.ts` | 2 | REQ-002 and REQ-003 both change `StickyScene.tsx`, so one unit holds both | port:1234, port:5173 |
| U4 | U2, U3 | `src/e2e/perf/scenario.ts`, `src/e2e/perf/gpu.config.ts`, `src/e2e/perf/gpu.perf.ts`, `src/e2e/perf/ci.config.ts`, `src/e2e/perf/ci.perf.ts`, `src/e2e/perf/report.ts`, `src/e2e/perf/baseline/ci-baseline.json`, `.github/workflows/ci.yml` | 3 | none | port:1240, port:5180 |
| U5 | U3 | `docs/architecture-overview.md`, `docs/component-registry.md`, `README.md`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/quirks.md`, `src/canvas-web/component.yml`, `src/e2e/docs/`, `src/e2e/component.yml`, `product.yml`, `docs/manifest/README.md` | 3 | none | none |

## Assumptions

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | The 9-run trimmed mean keeps CI noise under 10% | The gate flakes or needs a wider window |
| A-002 | Headless Chromium in CI runs WebGL through SwiftShader | The CI suite cannot start the scene |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |

## Spike findings

A P0 spike drew 2,000 stickies with PixiJS 8.23.0 in headless Chromium on SwiftShader.

| Variant | First render (ms) | Render CPU per frame (ms) | p95 frame interval (ms) |
|---------|-------------------|---------------------------|--------------------------|
| No culling | 406 | 2.0 to 2.1 | 33.4 |
| Culling | 421 | 0.8 to 1.2 | 16.8 |
| Culling and no text below 50% | 62 | 0.8 to 1.0 | 16.7 |
| Also bitmap text and shared shapes | 54 | 0.8 to 1.3 | 16.7 |

- The design keeps culling with no text below 50% (ADR-0008). Bitmap text gave no steady-state gain.
- Culling uses `cullable`, `cullArea`, and `Culler.shared.cull(stage, viewRect, false)` before each render.
- Headless frame intervals stop at the 16.7 ms display cap, so they cannot show a 10% regression.
- Mean render CPU per frame varied by 13% between runs. A CPU calibration loop did not reduce that noise.
- U4 measured the run-to-run spread of each candidate over 12 runs, and recorded the result in ADR-0009. The 10% trimmed mean over 9 runs gave the lowest spread, at 2.8%. Plain medians fail because the browser rounds measures to 0.1 ms.
- U4 dropped calibration, which raised the spread in every candidate. The sync latency noise floor is 1 ms.
