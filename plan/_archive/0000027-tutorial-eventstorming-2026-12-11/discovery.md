---
title: "Discovery - 0000027-tutorial-eventstorming"
summary: "Raw findings before the self-check for the EventStorming session tutorial."
---
# Discovery - 0000027-tutorial-eventstorming

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000026 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `bc7de23` after PR #26 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.17.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`.
- The roadmap row asks for the rest of an eventstorming.com session: timeline, hotspots, actors and systems, commands and policies, read models, aggregates, and tech notes.
- `src/canvas-web/src/tutorial.ts` holds six steps from 0000026: welcome, big-picture, first-event, chaotic-exploration, timeline, and finish. A step is data with an optional check over canvas snapshots.
- A snapshot sticky holds `id`, `kind`, `x`, and `y`. It holds no note flag, so no check can see a technology note.
- `tutorialProgress.ts` stores version 1 with a step index. Adding steps before `finish` shifts the stored index of the finish step.
- `PHASE_KINDS` offers command, policy, and read model in Process Modelling, and aggregate only in Software Design.
- A sticky note is optional on the `Sticky` type and set through the edit form.
- Constraining ADRs: ADR-0006, ADR-0024, ADR-0025, ADR-0037, and ADR-0038.
- Backlog: empty.
- Repo instructions: none.
