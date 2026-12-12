---
title: "Discovery - 0000032-tutorial-progress-sync"
summary: "Raw findings before the self-check for tutorial progress kept on the sync server."
---
# Discovery - 0000032-tutorial-progress-sync

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000031 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `d02037c` after PR #32 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.22.0`. `versionPolicy` is `max-component-version`.
- The roadmap row asks the sync server to keep each person's tutorial progress per canvas. Progress then follows the person to any browser.
- `src/canvas-web/src/tutorialProgress.ts` stores version 3 in localStorage, per subject and canvas: `stepId`, `start`, `events`, and `heard` (ADR-0044).
- The store interface is synchronous: `load()`, `save()`, and `clear()`. `TutorialPanel` calls `load()` once at mount and `save()` on a step change or a new action.
- No code calls `clear()` on one store. Sign-out calls `clearAllTutorialProgress()` for the browser (ADR-0038).
- `main.tsx` awaits `openCanvas` before the first render, then builds each API client with the bearer token.
- The sync server has migrations 001 to 004. The last proposal is M-007, schema version 0.9.0 to 0.10.0.
- `canvasApi.ts` holds the per-canvas REST routes. Each route checks the origin, the caller, and canvas membership. A `write` route refuses viewers.
- `index.ts` builds memory stores without a database URL, and Postgres stores with one. The e2e stack uses memory storage.
- The snapshot holds sticky ids, kinds, positions, and the note flag. It holds no sticky text.
- Constraining ADRs: ADR-0038, ADR-0039, ADR-0042, ADR-0043, and ADR-0044.
- Backlog: 0000034 (MCP start timing flake). It serves no tutorial row.
- Repo instructions: none.
