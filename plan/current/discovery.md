---
title: "Discovery - 0000041-undo-sticky-delete"
summary: "Raw findings before the self-check for undoing a sticky delete."
---
# Discovery - 0000041-undo-sticky-delete

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000040 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `969922a` after PR #42 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.0`, under `max-component-version`. `canvas-web` is at `0.23.3`.
- `handleDelete` in `src/canvas-web/src/CanvasPage.tsx` calls `deleteSticky` at once, with no confirm and no undo. Focus moves to the next item.
- The sticky list is the only place that deletes a sticky.
- `deleteSticky` in `board-model` removes the sticky map from the `stickies` root in an implicit transaction with a null origin.
- Yjs offers `Y.UndoManager`, which can track one origin and restore a deleted map with its fields.
- The page has one polite live region for moves and tutorial steps.
- Tests: `src/canvas-web/test/edit-move-delete.test.tsx` and `test/canvas-page.test.tsx`.
- Constraining ADRs: ADR-0025 (keyboard access) and ADR-0020 (update checks).
- Backlog: empty.
- Repo instructions: none.
