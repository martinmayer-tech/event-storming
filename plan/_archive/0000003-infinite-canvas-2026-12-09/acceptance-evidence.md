---
title: "Acceptance Evidence - 0000003-infinite-canvas"
summary: "Checks, security, execution, and docs results that support acceptance."
---
# Acceptance Evidence - 0000003-infinite-canvas

**Decision:** accepted by the agent. 14 of 15 criteria pass in the running app. REQ-004 AC-3 is not-verifiable, because the session has no MacBook. No security finding stays open.

## Checks

| Check | Result |
|-------|--------|
| Library audit | pass. The e2e package adds `@hocuspocus/provider`, `yjs`, `vitest`, and two workspace packages, all already in the workspace. |
| Semantic coverage | pass. Each of the 15 criteria maps to a named test. |
| Lint | pass |
| Typecheck | pass |
| Unit tests in a clean clone | pass. 73 tests before the security fixes. |
| Full suite after the security fixes | pass. 75 Vitest cases and 10 Playwright cases. |
| Build | pass |
| Archetype gates | pass. No gates installed. |
| Baseline | No new or inherited failing suite |

The run took 2 rework cycles:

- REQ-005: the metric name and the sync noise floor.
- REQ-003 and REQ-004: the security fixes.

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1 to AC-3 | `src/canvas-web/test/viewport.test.ts:16`, `:37`, `:69` |
| REQ-002 AC-1 | `src/canvas-web/test/zoom-controls.test.tsx:52` |
| REQ-002 AC-2, AC-3 | `src/e2e/tests/pan-zoom.spec.ts:68`, `:110` |
| REQ-003 AC-1, AC-2 | `src/canvas-web/test/scene-culling.test.ts:13`, `:40` |
| REQ-003 AC-3 | `src/e2e/tests/pan-zoom.spec.ts:128`, `:136` |
| REQ-004 AC-1 | `src/e2e/perf/seed.test.ts:20` |
| REQ-004 AC-2, AC-3 | `src/e2e/perf/gpu.perf.ts:9`, `src/e2e/perf/report.test.ts` |
| REQ-005 AC-1 | `src/e2e/perf/gate.test.ts:14`, `:47`, `:61` |
| REQ-005 AC-2, AC-3 | `src/e2e/perf/ci.perf.ts:55` |

## Security

- No critical or high finding.
- The fixes cover S-001 (medium) and S-002 to S-004 (low):
  - S-001: a cap on render measures.
  - S-002 and S-003: bounds on zoom and pan input.
  - S-004: escaped report text.
- `pnpm audit --audit-level high` found no known vulnerabilities.
- See `plan/current/security-report.md`.

## Execution

- Chromium on the dev servers verified pan, zoom, buttons, culling, labels, and the render measure.
- `seedCanvas` wrote 2,000 stickies, and a page listed all of them.
- `pnpm perf:ci` exited 0 with a frame ratio of 0.979 and a sync ratio of 0.838. It took 2 minutes 45 seconds.
- `PERF_UPDATE_BASELINE=1 pnpm perf:ci` wrote all 5 baseline fields.
- `pnpm perf:gpu` wrote both reports and exited 1 on the software renderer, as designed. Each phase showed a mean of 60 fps and a p95 frame interval of 16.8 ms or less.
- REQ-004 AC-3 is not-verifiable. Only a MacBook run with a GPU proves the 60 fps target.
- See `plan/current/verification-report.md`.

## Search evidence

`xvfb-run` exists at `/usr/bin/xvfb-run`, so the headed GPU suite ran on a virtual display. No other program went missing.

## Docs edit pass

- The pass covered 19 changed docs in 1 cycle. It reworded 2 ADR lines and corrected 3 test counts against the code.
- The final `prose-check.mjs` run exited 0.
