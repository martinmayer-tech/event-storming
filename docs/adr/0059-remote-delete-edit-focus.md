---
title: "ADR 0059: Edit focus after a remote delete"
summary: "When another client deletes the sticky under edit, the page closes the form, names the sticky, and moves focus from the page body as a local delete does."
status: "proposed"
component: "canvas-web"
version: "0.24.1"
---
# ADR-0059 - Edit focus after a remote delete

**Feature:** 0000043-remote-delete-edit-focus
**Decided by:** agent
**Date:** 2026-12-12T05:26:10Z

## Context

The edit form renders inside its sticky's list item. The open form hides **Delete**, so only another client or an agent can remove that sticky. When another client deletes that sticky, the item unmounts with the form. Focus falls to the page body, and nothing tells the person why. ADR-0025 asks that every action keeps keyboard focus in a known place.

## Decision

- An effect on the sticky list notices when the sticky under edit is gone. It clears `editingId`.
- The live region reads "Another person deleted {label}".
- If focus sits on the page body, it moves to the next sticky's **Edit** button. With no next sticky, it moves to **Sticky text**. A local delete uses the same order.
- If focus sits on another control, the page leaves it there.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Keep the form open with a "deleted" notice | The person keeps their unsaved text | Save would write to a sticky that no longer exists | A save must not recreate a sticky by accident |
| Always move focus | One rule | Takes focus from a control the person chose | Focus moves only when it was lost |
| Announce only | Smallest change | Focus stays on the page body | Keyboard users still lose their place |

## Consequences

- A keyboard or screen reader user hears the delete and carries on from a known control.
- Unsaved text in the form goes with the sticky. ADR-0056 undo covers only the person's own deletes.

## Related ADRs

- ADR-0025 - related-to
- ADR-0056 - related-to
