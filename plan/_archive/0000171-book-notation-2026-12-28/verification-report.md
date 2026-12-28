# Verification Report - 0000171-book-notation

## Started

- Every Vitest suite that the change touches, lint, and the type checks ran on the tree.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout, so the agent stopped nothing in it. Its Keycloak on port 8080 served the sign-in for the local runs.
- The agent ran its own sync server on port 1240 and the built pages on port 5180. A local Playwright config drove them, and it stays out of git.
- A full Chromium run passed 43 of 62 tests. The other 19 fail on main in the same set-up. They call port 1234, need the other stack's sign-in theme, or need fake media flags.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 to AC-3: book kinds | Vitest | verified | book-notation.test.ts in board-model, phase-tools.test.ts and sticky-tools.test.ts in agent-mcp |
| REQ-001 AC-4: perf seed | Vitest | verified | seed.test.ts writes 250 of each of the first eight kinds |
| REQ-002 AC-1 to AC-4: colours and shapes | Vitest | verified | book-notation.test.tsx and sticky-styles.test.ts check hue, chroma, size, contrast, and pair lightness |
| REQ-002 AC-5: Pain points | Vitest and Playwright | verified | book-notation.test.tsx, pain-points-panel.test.tsx, and book-notation.spec.ts |
| REQ-003 AC-1 to AC-5: kind picker | Vitest and Playwright | verified | kind-picker.test.tsx covers icons, keys, type-ahead, Escape, and presses. book-notation.spec.ts and keyboard.spec.ts drive it in Chromium |
| REQ-004 AC-1 to AC-5: rail guides | Vitest and Playwright | verified | kind-guide.test.tsx and book-notation.spec.ts read the tooltip, its place, and the description |
| REQ-004 AC-6: stable screenshot | Playwright | verified | keyboard.spec.ts passes. Its board shot hides the tooltip |
| REQ-005 AC-1: axe-core | Playwright | verified | book-notation.spec.ts finds no serious or critical violation in three states |
| REQ-005 AC-2: specs on the picker | Playwright | verified | a11y, shared-changes, pan-zoom, phases-notes, tutorial, keyboard, and board-chrome pass |
| REQ-005 AC-3: records | Review | verified | ADR-0188, README, interface contracts, coverage counts, and the changelog |
