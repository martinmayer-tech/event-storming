---
title: "ADR 0078: Undo delete one step"
summary: "Each undo returns the sticky id from the stack item it applied, not from a parallel list."
status: "proposed"
component: "canvas-web"
version: "0.24.17"
---
# ADR-0078 - Undo delete one step

**Feature:** 0000062-undo-delete-one-step
**Decided by:** agent
**Date:** 2026-12-12T14:50:23Z

## Context

ADR-0056 keeps the page's own sticky deletes on a Y.UndoManager stack. A parallel `ids` array held one sticky id per delete, and `undo` popped the last one. Y.UndoManager skips a stack item whose undo changes nothing. That happens when the deleted sticky came back by import or from another client. One undo then pops two items, so the array falls out of step. The page announced and focused the wrong sticky.

## Decision

- `remove` stores the sticky id in the meta of the stack item it adds.
- `undo` returns the id from the item that the `stack-item-popped` event names.
- The parallel array goes.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Pop the array once per skipped item | Keeps the array | Yjs reports no count of skipped items | No reliable signal to count with |
| Drop a stack item when its sticky comes back | One undo per delete always acts | Needs a watch on every remote change | More code for the same answer |

## Consequences

- One undo names and focuses the sticky it restored.
- A skipped item no longer leaves a stale id behind.
- canvas-web moves to 0.24.17.

## Related ADRs

- ADR-0056 - related-to
