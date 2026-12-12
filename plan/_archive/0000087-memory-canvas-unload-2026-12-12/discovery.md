---
title: "Discovery - 0000087-memory-canvas-unload"
summary: "Raw findings before the self-check for the memory canvas unload."
---
# Discovery - 0000087-memory-canvas-unload

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000086 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #88 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.41`. sync-server `0.18.15`.
- `createSyncServer` in `index.ts:415` gives Hocuspocus a store only when the options hold `databaseUrl`.
- With `SYNC_STORAGE=memory`, Hocuspocus drops a canvas document when the canvas unloads.
- The interface contract (line 36) says memory mode keeps canvases until a restart.
- Quirk Q-22 in the sync-server quirks records the loss for a REST write with no client.
- A probe (hunt pass 7, `memunload.mts`) set the phase and added a sticky over REST. After 12 s, the canvas held 0 stickies and the default phase. History still listed the add.
- Playwright runs the server with `SYNC_STORAGE=memory` (`src/e2e/playwright.config.ts:28`).
- Constraining ADRs: ADR-0011 (canvas storage and memory mode), ADR-0014 (memory stores).
- Backlog: empty.
- Repo instructions: none.
