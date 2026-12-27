# Acceptance Evidence - 0000170-smooth-board

1. Checks: lint exit 0, types exit 0, archetype gates none installed. Tests passed: canvas-web 599, e2e vitest 169, board-model 288, and sync-server 462. Self-corrections: 2.
   - The perf scenario signed in with the Stickies panel open. It now opens the panel in its own phase.
   - The memoised rows slowed the panel open. Rows out of view now skip layout and paint.
2. Security: no finding. See `security-report.md`.
3. Execution: three paired perf runs against a copy of main, and `smooth-board.spec.ts` in Chromium with axe-core. CI runs every spec in three browsers and the Performance gate.
4. Search evidence: none needed.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` and `docs-check.mjs` exit 0.
