---
title: "Discovery - 0000036-tutorial-progress-snapshot-size"
summary: "Raw findings before the self-check for tutorial progress on large canvases."
---
# Discovery - 0000036-tutorial-progress-snapshot-size

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000035 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `868982f` after PR #37 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.0`, under `max-component-version`. `canvas-web` is at `0.23.1`.
- `snapshotCanvas` in `src/canvas-web/src/tutorial.ts` stores every sticky in the start snapshot: id, kind, x, y, and a note flag.
- One sticky takes about 106 bytes of JSON. The server caps a progress body at 256 KiB, so a canvas of about 2,470 stickies passes the cap.
- An import may hold 10,000 stickies (`MAX_IMPORT_STICKIES`).
- Past the cap, each PUT answers 400 `body-too-large`. `createSyncedTutorialProgress` swallows the error, so progress stops following the person with no sign.
- The step checks read the start snapshot to find new, moved, and newly noted stickies.
- The panel mounts with the page and runs its checks only while open.
- `pullTutorialProgress` writes the server record over the browser copy whenever the server holds one.
- The server checks only that `start.stickies` is an array, and stores the record as sent.
- Constraining ADRs: ADR-0038, ADR-0044, ADR-0045, and ADR-0049.
- Backlog: empty.
- Repo instructions: none.
