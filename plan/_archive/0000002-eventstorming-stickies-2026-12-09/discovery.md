---
title: "Discovery - 0000002-eventstorming-stickies"
summary: "Raw discovery-pass findings for the EventStorming sticky types."
---
# Discovery - 0000002-eventstorming-stickies

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/0000001-walking-skeleton-2026-12-09/` exists, and `src/` holds three components |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `88ba374` after PR #1 merged |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`docs/about.md`): `0.1.0`
- Prior features (`plan/_archive/`): 0000001-walking-skeleton, 2026-12-09, two clients share stickies on one canvas.
- Constraining ADRs: 0002 PixiJS, 0003 canvas document schema, 0004 workspace and CI, 0005 pack-tests path check.
- Component map: `board-model` defines the schema, `sync-server` owns canvas documents, and `canvas-web` renders and edits.
- Baseline: 15 Vitest cases pass in a clean clone. `plan/current/baseline-failures.md` holds `None.`
- Backlog: 0000012 (origin allowlist) and 0000013 (server-side validation) serve row 5 or row 7. Both stay in the backlog.
- Sources: `www.eventstorming.com` fails DNS from this session. The colour legend comes from the DDD Crew glossary cheat sheet and other secondary sources.
