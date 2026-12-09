---
title: "Security Report - 0000003-infinite-canvas"
summary: "Security review of pan, zoom, culling, and the performance suites."
---
# Security Report - Infinite canvas and performance

**Feature:** 0000003-infinite-canvas
**Version:** 0.3.0

## Summary

**Overall Risk Assessment:** none open
**Components Reviewed:** canvas-web, e2e, CI workflow
**Review Scope:** the whole feature, `git diff origin/main...HEAD`

No critical or high finding exists. The agent mitigated S-001 to S-004 in a rework. The view state stays in the browser and never enters the shared document.

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | medium | config | canvas-web | `?perf=1` makes `measureRenders` add one `canvas-render` measure per render (`src/canvas-web/src/StickyScene.tsx:383,413`). Nothing clears the measures in the app. A crafted link makes the tab grow its entry buffer until the page is closed. | Cap the flag to non-production builds, or call `performance.clearMeasures` after each measure. Mitigated: the render hook clears the measures at 5,000 entries (`StickyScene.tsx:330`). | mitigated |
| S-002 | low | injection | canvas-web | A finite but huge negative `deltaY` makes `Math.exp` return Infinity (`StickyScene.tsx:299`). `zoomAt` then throws a `RangeError` at `src/canvas-web/src/viewport.ts:67`. The wheel handler does not catch it. The view stays unchanged and the page stays usable. | Mitigated: `onWheel` clamps deltaY to ±500 and drops non-finite factors (`StickyScene.tsx:305-307`). | mitigated |
| S-003 | low | injection | canvas-web | Repeated pans of huge finite deltas can overflow `view.x` to Infinity (`viewport.ts:54`). Every later call then throws at `viewport.ts:27`. Only a reload or the Reset view button restores the view, because `reset` skips the checks. | Mitigated: `panBy` and `zoomAt` clamp the offset to `MAX_OFFSET`, 1e9 pixels (`viewport.ts:29,62-63,82-83`). | mitigated |
| S-004 | low | injection | e2e | `renderGpuMarkdown` and `renderCiMarkdown` write the renderer string unescaped (`src/e2e/perf/report.ts:187,239`). The string comes from the browser driver, so a pipe or newline could break the layout. It sits outside a table, and no HTML renders. | Mitigated: `escapeMarkdownCell` escapes pipes, backticks, and newlines (`report.ts:99,111,164`). | mitigated |
| S-005 | informational | injection | canvas-web | The wheel handler calls `preventDefault` on the canvas element only (`StickyScene.tsx:291,304`). It drops events with non-finite deltas or coordinates at line 293. Pan drops non-finite pointer points at line 276. | none | mitigated |
| S-006 | informational | injection | canvas-web | Scale clamps to 0.1 through 4 (`viewport.ts:68`). Culling hides off-screen stickies (`src/canvas-web/src/sceneCulling.ts:105`). Labels hide below 50% zoom (`sceneCulling.ts:116`). | none | mitigated |
| S-007 | informational | injection | canvas-web | Cleanup removes the wheel listener and all four stage listeners (`StickyScene.tsx:305-311`). The unmount path calls `stopPan` at line 425 and destroys the app at line 430. The resize listener at line 411 dies with the renderer. | none | mitigated |
| S-008 | informational | injection | e2e | `seedCanvas` checks the canvas id against `^[a-z0-9-]{1,64}$` (`src/e2e/perf/seed.ts:37`). It limits count to 10,000 and columns to 200 (`seed.ts:40-41`). The URL is a constant (`src/e2e/perf/scenario.ts:5`). | none | mitigated |
| S-009 | informational | injection | e2e | `readBaseline` caps the file at 4,096 bytes (`src/e2e/perf/ci.perf.ts:32`). It type-checks each field (`ci.perf.ts:41-51`). `assertBaselineValue` rejects non-finite or non-positive values (`src/e2e/perf/gate.ts:285`). | none | mitigated |
| S-010 | informational | injection | e2e | Report paths are constants resolved from `import.meta.dirname` (`ci.perf.ts:9`, `src/e2e/perf/gpu.perf.ts:7`). No user input reaches a path. Canvas ids use only `newCanvasId`. | none | mitigated |
| S-011 | informational | config | CI | The workflow sets `permissions: contents: read` at the top (`.github/workflows/ci.yml:8`). The `perf` job inherits it and sets none of its own, like the other jobs. | none | mitigated |
| S-012 | informational | config | CI | The `perf` checkout sets `persist-credentials: false` (`ci.yml:64`). All four actions pin full commit SHAs (`ci.yml:62,65,66,75`). The job passes no secrets and sets only `CI: "true"`. | none | mitigated |
| S-013 | informational | data-exposure | CI | The `perf-report` artifact holds `ci-report.json` and `ci-report.md`. These hold the renderer string, run counts, and timings. No environment values, tokens, or paths appear. The 14-day retention is short. The baseline commit hash is public. | none | mitigated |
| S-014 | informational | data-exposure | e2e | The only logging is `console.log` of the report (`ci.perf.ts:90`, `gpu.perf.ts:11`). `console.warn` in canvas-web is unchanged. | none | mitigated |
| S-015 | informational | config | repo | `perf-report/` is in `.gitignore`, so reports do not enter commits. | none | mitigated |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| All workspace packages | lockfile at HEAD | none (`pnpm audit --audit-level high` exits 0 with "No known vulnerabilities found") | none | none |
| `@hocuspocus/provider` | 4.10.0 | none | none | none |
| `yjs` | 13.6.33 | none | none | none |
| `vitest` (dev) | 5.1.2 | none | none | none |

The e2e package is private and its new dependencies run in tests only. No new workspace dependency reaches a shipped image.

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Memory growth through the perf flag | A crafted link with `?perf=1` | canvas-web | low | low | The flag changes only the viewing tab | none after S-001 fix |
| Wheel event with extreme delta | Scripted or hostile device input | canvas-web | low | low | Non-finite values dropped, scale clamped | none after S-002 fix |
| Report layout break | A renderer string with a pipe or newline | e2e | low | low | The string comes from the local browser | none after S-004 fix |
| Secret leak through the artifact | Report upload | CI | low | low | The report holds timings only | none |
| Large document slows the client | Many stickies from any client | canvas-web | medium | medium | Culling and hidden labels (S-006). The server accepts any update (0000002 S-001). | Server limits sit in backlog 0000013 |

## Risk register cross-check

| Risk | Code state |
|------|------------|
| R-001 CI noise fails the gate | Code supports the mitigation: 9 runs, trimmed mean, 1 ms sync floor (`ci.perf.ts:14`, `gate.ts:280`). Open until CI proves it. |
| R-002 4,000 text objects slow the frame | Mitigated in code by culling and label hiding. Open until the GPU run. |
| R-003 No GPU run here | Accepted. `isSoftwareRenderer` marks a software run invalid (`report.ts:90,171`). |
| R-004 Sticky drag also pans | Mitigated. `StickyScene.tsx:164` stops propagation. |
| R-005 Wheel scrolls the page | Mitigated. `StickyScene.tsx:291,304` use `passive: false` and `preventDefault`. |
| R-006 Seed script writes to any canvas | Accepted. The URL is a constant and the script ships in no image. |
| R-007 Existing e2e tests break | Mitigated in code. The default view is the identity (`viewport.ts:17`). Verification covers the run. |

## Recommendations

1. Keep the render measure cap, zoom clamp, pan clamp, and cell escaping covered by tests (S-001 to S-004).
2. Validate document updates on the server (backlog 0000013).

No critical or high finding is open.
