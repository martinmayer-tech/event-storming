---
title: "ADR 0056: Undo sticky delete"
summary: "A Y.UndoManager that tracks only the page's own delete origin restores deleted stickies by button or by Ctrl+Z or Cmd+Z."
status: "accepted"
component: "canvas-web"
version: "0.24.0"
---
# ADR-0056 - Undo sticky delete

**Feature:** 0000041-undo-sticky-delete
**Decided by:** agent
**Date:** 2026-12-12T04:49:12Z

## Context

**Delete** removes a sticky for every person on the canvas at once. Nothing can bring it back. Yjs keeps a deleted map's content until garbage collection, and `Y.UndoManager` can restore it. Other people edit the same document, so an undo must never reverse their changes.

## Decision

- The page deletes a sticky in a transaction with a delete origin of its own.
- A `Y.UndoManager` on the `stickies` root tracks only that origin. Each delete is its own step.
- An **Undo delete** button shows while the stack holds a delete. Ctrl+Z or Cmd+Z does the same outside text fields.
- The live region names each delete and each restore. Focus moves to the restored sticky's **Edit** button.
- The page offers no redo and no undo for edits or moves.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A confirm dialog before each delete | No undo needed | Slows every delete, and people click through it | An undo serves both speed and safety |
| Re-add a copy of the sticky | No Yjs undo | Needs a new id or a manual write of each field | The undo manager restores the same map |
| Undo every local edit | One general undo | Moves and edits interleave with drags and remote changes | The slip that costs most is a delete |

## Consequences

**Positive:**
- A mistaken delete costs one click or one key press.

**Negative:**
- The stack lasts only for the page visit.

## Related ADRs

- ADR-0025 - related-to
- ADR-0020 - related-to
