---
title: "Verification Report - 0000043-remote-delete-edit-focus"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000043-remote-delete-edit-focus

## Started

- The Playwright web servers: the sync server on 1234 with memory storage, and the Vite page on 5173, with the local Keycloak.
- A scratch Playwright spec in `src/e2e/tests-verify/`, deleted after the run.

## Run

1. `alice` signed in to one new canvas in two browsers, A and B.
2. Browser A added two stickies and opened the edit form on the first, with focus and new text in its **Text** field.
3. Browser B deleted that sticky. Then it deleted the second sticky while browser A edited it.
4. Browser A opened the form on a third sticky and moved focus to **Sticky kind**. Browser B deleted that sticky.
5. The spec ran axe-core after the first remote delete.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Browser | verified | The form closed in browser A. Focus moved to "Edit Domain event: Order shipped". The live region read "Another person deleted Domain event: Order placed". |
| REQ-001 AC-2 | Browser | verified | With no next sticky, focus moved to **Sticky text**. With focus on **Sticky kind**, focus stayed there. Each delete gave its own live message. **Undo delete** never showed in browser A. |

axe-core found 0 serious or critical violations after the remote delete.
