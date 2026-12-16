---
title: "Discovery - 0000125-facilitator-usability-kit"
summary: "Raw findings before the self-check for the facilitator usability kit."
---
# Discovery - 0000125-facilitator-usability-kit

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000126 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` at `origin/main` after PR #125 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.77`. canvas-web `0.24.32`.
- Roadmap row 123: a usability test plan and session script let the human run sessions with real facilitators.
- The eighth goal names "Prepare usability testing with real facilitators". The agent cannot recruit people, so the kit prepares and the human runs.
- The tutorial in `src/canvas-web/src/tutorial.ts` holds 23 steps in `TUTORIAL_STEPS`, across 7 sections.
- No usability material exists in `docs/` or `src/`.
- The clean-clone baseline exited 1: the clone has no `node_modules`. The baseline runs in the working tree instead.
- Backlog: empty.
- Repo instructions: none.
