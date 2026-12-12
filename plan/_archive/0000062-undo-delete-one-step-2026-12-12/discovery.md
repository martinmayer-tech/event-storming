---
title: "Discovery - 0000062-undo-delete-one-step"
summary: "Raw findings before the self-check for the undo delete step fix."
---
# Discovery - 0000062-undo-delete-one-step

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000061 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #63 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.16`. `canvas-web` is at `0.24.15`.
- `deleteUndo.ts` keeps one sticky id per delete in an `ids` array. `undo()` calls `manager.undo()` and pops the last id.
- Y.UndoManager skips a stack item whose undo changes nothing. It then pops the next item in the same call.
- A scratch probe against Yjs 13.6.33 confirmed it. The probe deleted A, then B, then set B again from another origin.
- One `undo()` popped both stack items and restored A. The old code then answers B, so the page focuses and announces the wrong sticky.
- The `ids` array then holds a stale A, and every later undo answers the wrong id.
- An import or a remote client can re-add a deleted id. Both write with another origin.
- The `stack-item-popped` event names the popped item. Each stack item carries a `meta` map for such data.
- Tests: `canvas-web/test/delete-undo.test.tsx` holds 4 tests.
- Constraining ADRs: ADR-0056 (undo sticky delete).
- Backlog: empty.
- Repo instructions: none.
