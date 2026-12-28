# Acceptance Evidence - 0000176-book-tutorial

1. Checks: lint exit 0, types exit 0, archetype gates none installed. Tests passed: board-model 352, canvas-web 750, agent-mcp 153, e2e 173, and sync-server 476 with 100 skipped. Self-corrections: 2.
   - The Workshop panel covered the dock once the dock wrapped at 768 px. The side column now reads the dock's height.
   - The tutorial reload case reloaded before its last save reached the server. It now waits for that save.
2. Security: no finding. See `security-report.md`.
3. Execution: `guided-content.spec.ts` in Chromium with axe-core, 2 of 2, plus `tutorial.spec.ts` and eleven related specs. The tutorial voice case failed here, as before this run. CI runs every spec in three browsers and the Performance gate.
4. Search evidence: none needed.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` and `docs-check.mjs` exit 0.
6. Marker note: the U4, U5, and U6 RED markers share one second, because one loop of runs showed all three. The build log carries the standing waiver.
