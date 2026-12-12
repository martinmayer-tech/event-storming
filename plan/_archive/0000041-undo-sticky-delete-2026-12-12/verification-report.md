---
title: "Verification Report - 0000041-undo-sticky-delete"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000041-undo-sticky-delete

## Started

- The Playwright web servers: the sync server on 1234 with memory storage, and the Vite page on 5173, with the local Keycloak.
- A scratch Playwright spec in `src/e2e/tests-verify/`, deleted after the run.

## Run

1. `alice` signed in to one new canvas in two browsers, A and B.
2. Browser A added a sticky, set its note and position, deleted it, and pressed **Undo delete**.
3. Browser A deleted two stickies, then pressed Ctrl+Z in the **Sticky text** box and twice on the page.
4. Browser B deleted a sticky. Browser A moved its own sticky, then pressed Ctrl+Z.
5. The spec ran axe-core while **Undo delete** showed.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Browser | verified | The sticky left browser B, then returned in both browsers. Browser B read X 321, Y 123, and note "Runs on Kafka". Focus sat on its **Edit** button. The live region read "Deleted Domain event: Order placed", then "Restored Domain event: Order placed". The button then hid. |
| REQ-001 AC-2 | Browser | verified | Ctrl+Z in **Sticky text** restored nothing. Two Ctrl+Z presses on the page restored "Order shipped" first, then "Order placed". Browser B showed both. |
| REQ-001 AC-3 | Browser | verified | After the remote delete, browser A showed no **Undo delete**. Ctrl+Z after a local move kept the sticky at X 400, Y 200 in browser B. |

The unit test at `src/canvas-web/test/delete-undo.test.tsx:53` checks that the restored sticky keeps its id. The browser run shows the same label and position.

axe-core found 0 serious or critical violations with **Undo delete** on the page.
