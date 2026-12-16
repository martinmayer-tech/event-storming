---
title: "Discovery - 0000124-canvas-load-test"
summary: "Raw findings before the self-check for the canvas load test."
---
# Discovery - 0000124-canvas-load-test

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000126 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #124 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.76`. e2e `0.24.9`.
- `src/e2e/perf/scaleLatency.ts` gates 20 Hocuspocus clients behind a 50 ms per hop proxy. Every client signs in as `alice`, and each sample adds a sticky only.
- No test runs agents beside people on one canvas, and no test edits, moves, or deletes under load.
- No test compares the final canvas across every client and the REST list.
- The owner issues agent tokens with `POST /api/v1/canvases/{canvasId}/agent-tokens`, at most 20 active per canvas (ADR-0019).
- Agents write stickies with `POST`, `PATCH`, and `DELETE` on `/api/v1/canvases/{canvasId}/stickies`. No sticky route sets a rate limit (ADR-0117).
- The CI performance suite starts its own sync server with `SYNC_STORAGE=memory` from a Playwright config (`src/e2e/perf/ci.config.ts`).
- Backlog: empty.
- Repo instructions: none.
