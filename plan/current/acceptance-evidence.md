# Acceptance Evidence - 0000198-export-snapshots

1. Checks: eslint exit 0, types exit 0 in five packages, archetype gates none installed. Tests passed: board-model 574, agent-mcp 320, canvas-web 933, e2e vitest 173, and sync-server 621 with 117 skipped. Self-corrections: 9.
2. Security: no open finding. See `security-report.md`.
3. Execution: alice saves "After chaotic exploration" from the History panel, adds two stickies, and saves a second snapshot. The first opens read-only with its five stickies and two lanes. Compare marks the two added stickies on the later board and lists them under "Added (2)".
4. Search evidence: `snapshots.spec.ts` saves a snapshot by keyboard and opens one. It exports the canvas file and compares two snapshots by keyboard. axe-core finds no serious or critical violation in the list or either dialog.
5. Docs edit pass: 1 cycle inline. `prose-check.mjs` and `docs-check.mjs` exit 0.
6. Scope changes: no compare against the live board, and no restore button. A person imports the canvas file into a new board instead. ADR-0210 records both.
