---
title: "Discovery - 0000031-tutorial-reload-events"
summary: "Raw findings before the self-check for tutorial actions that survive a reload."
---
# Discovery - 0000031-tutorial-reload-events

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000030 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `7c201f5` after PR #31 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.21.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`.
- The roadmap row asks the actions of the current step to stay with the saved progress. A reload then never asks the learner to repeat them.
- `src/canvas-web/src/tutorialProgress.ts` stores version 2: `stepId` and the `start` snapshot, per subject and canvas in localStorage. It still reads version 1.
- Canvas steps compare the live canvas with the saved `start` snapshot, so they already survive a reload.
- Activity steps read `events` and `heard` (ADR-0040, ADR-0043). `CanvasPage` holds both in page memory, so a reload clears them. The share, history, chat, and voice steps then show "Not done yet" again.
- `people` comes from the live presence push, so it needs no storage.
- `TutorialPanel` slices the page events from the step start, and `goTo` saves progress on each step change.
- Row 0000032 moves this record to the sync server (ADR-0042), so the record shape set here carries forward.
- Constraining ADRs: ADR-0038, ADR-0039, ADR-0040, ADR-0042, and ADR-0043.
- Backlog: 0000034 (MCP start timing flake). It serves no tutorial row.
- Repo instructions: none.
