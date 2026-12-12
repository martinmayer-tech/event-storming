---
title: "Discovery - 0000043-remote-delete-edit-focus"
summary: "Raw findings before the self-check for edit focus after a remote delete."
---
# Discovery - 0000043-remote-delete-edit-focus

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000042 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `fd63568` after PR #44 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.1`, under `max-component-version`. `canvas-web` is at `0.24.0`.
- `CanvasPage.tsx` finds the sticky under edit with `stickies.find` on `editingId`. The form renders inside that sticky's list item.
- When another client deletes that sticky, the list item and the form unmount. Focus falls to the page body, and the live region says nothing.
- `editingId` keeps the id of the deleted sticky.
- While the form is open, the sticky shows no **Delete** button. Only another client, or an agent, can remove it.
- A local delete moves focus to the next sticky's **Edit** button, or to **Sticky text** (`handleDelete`).
- Tests: `src/canvas-web/test/edit-move-delete.test.tsx` covers the edit form with a real Y.Doc.
- Constraining ADRs: ADR-0025 (keyboard access) and ADR-0056 (undo sticky delete).
- Backlog: empty.
- Repo instructions: none.
