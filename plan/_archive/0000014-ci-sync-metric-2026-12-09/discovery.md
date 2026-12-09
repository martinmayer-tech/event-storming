---
title: "Discovery - 0000014-ci-sync-metric"
summary: "Raw findings for the Performance gate failure on main after PR #3."
---
# Discovery - 0000014-ci-sync-metric

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/0000003-infinite-canvas-2026-12-09-2/` exists |
| Git pre-flight | `ccr-faa7b161-q4ts8j`, reset to `origin/main` after PR #3 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.3.0`
- Constraining ADRs: 0008 and 0009.
- CI on main `b6d89ce` fails the Performance gate. The other checks pass.
- `frameTimeMs` held steady: ratio 0.965 on main and 1.010 on the PR.
- `syncLatencyMs` moved from 38.3 ms on the PR run to 55.8 ms on main. The ratio of 1.491 fails the gate.
- Per-run sync medians on main ran from 45.8 to 61.1 ms. On the PR run they ran from 36.2 to 43.1 ms.
- This session measures about 3 ms. The CI value is ten times higher.
- The suite measures sync between two browser pages. Each page renders the Pixi scene through SwiftShader on the same 2-vCPU runner.
- Cause: the receiving page waits behind software rendering on its main thread. The metric follows runner CPU load, not the sync path.
- Calibration rose from 109.4 ms to 122.1 ms, so the main run had a slower runner. A rise of 12% does not explain a rise of 49%.
- `seed.ts` already writes through `@hocuspocus/provider` and the `board-model` API from Node.

## Light self-check

- Expected behaviour: the gate measures sync latency between two Node clients through the sync server.
- Acceptance check: the Performance gate passes on the PR and on main, with the sync spread inside the floor.
- Version bump: none. The change touches the test harness only.
