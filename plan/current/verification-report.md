# Verification Report - 0000172-multi-select

## Started

- Every Vitest suite, lint, and the type checks ran on the tree.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout, so the agent stopped nothing in it. Its Keycloak on port 8080 served the sign-in for the local runs.
- The agent ran its own sync server on port 1240 and the built pages on port 5180. A local Playwright config drove them, and it stays out of git.
- A full Chromium run passed 44 of 63 tests. The other 19 fail on main in the same set-up. They call port 1234, need the other stack's sign-in theme, or need fake media flags.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 to AC-3, AC-5: marquee, Shift, pan buttons, clear | Vitest and Playwright | verified | multi-select.test.tsx REQ-001, multi-select.spec.ts, pan-zoom.spec.ts AC-3 |
| REQ-001 AC-4: only changed edges redraw | Vitest and review | verified | `selectionDiff` test, and `markStickies` walks only that difference |
| REQ-002 AC-1 and AC-2: group drag and the press that narrows | Vitest and Playwright | verified | the drag writes one update for both stickies, and Ctrl+Z moves both back |
| REQ-002 AC-3 and AC-4: delete, duplicate, kind change | Vitest and Playwright | verified | multi-select.test.tsx REQ-002, the bar steps in multi-select.spec.ts |
| REQ-002 AC-5 and AC-6: one undo step each, named, and the count | Vitest and Playwright | verified | "Undo duplicate" and "Undo move" show, and the bar reads "2 selected" |
| REQ-003 AC-1: Ctrl+A, Escape, Delete | Vitest and Playwright | verified | multi-select.test.tsx REQ-003 AC-1 and the keys step of the spec |
| REQ-003 AC-2 to AC-4: checkboxes, Shift range, Select all | Vitest and Playwright | verified | multi-select.test.tsx REQ-003 and the panel step of the spec |
| REQ-003 AC-5: one row renders | Review | verified | `StickyRow` stays memoised and takes `checked` as its only new prop |
| REQ-004 AC-1: axe-core | Playwright | verified | multi-select.spec.ts finds no serious or critical violation with the bar and with the checkboxes |
| REQ-004 AC-2: specs that panned | Playwright | verified | pan-zoom.spec.ts pans with the right button. No other spec panned with a left drag on empty board |
| REQ-004 AC-3: records | Review | verified | ADR-0189, README, interface contract, coverage counts, and the changelog |
