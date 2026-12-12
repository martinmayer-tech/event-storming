---
title: "Discovery - 0000092-progress-stickies-shape"
summary: "Raw findings before the self-check for the progress stickies shape."
---
# Discovery - 0000092-progress-stickies-shape

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000091 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #93 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.46`. sync-server `0.18.17`.
- `isProgressRecord` in `tutorialProgress.ts:72` checks only that `start.stickies` is an array.
- The OpenAPI `TutorialProgress` schema says each `start.stickies` item is an object.
- A probe (hunt pass 8, `progress.mts`) stored `stickies: [1, "x", null]` with 200.
- canvas-web checks each field again when it loads a record (ADR-0044), so the browser drops such a record.
- Constraining ADRs: ADR-0044 (record format), ADR-0045 (progress routes), ADR-0100 (lone surrogates).
- Backlog: empty.
- Repo instructions: none.
