# Acceptance Evidence - 0000203-sticky-look-fixes

1. Checks: eslint exit 0, types exit 0 in five packages, archetype gates none installed. Tests passed: board-model 488, agent-mcp 299, canvas-web 877, e2e vitest 173, and sync-server 588 with 115 skipped. Self-corrections: 2.
2. Security: no open finding. See `security-report.md`.
3. Execution: on a hotspot in the app and in a board image, the name runs along the diamond's lower-left side, inside it. The pin sits beside the bottom corner. An agent's sticky reads "Agent: Claude" with no spark. The aggregate draws pale teal with a darker teal edge.
4. Search evidence: no e2e or rehearsal suite names the spark or the old teal. The rail and edit-in-place tests now expect the aggregate's own edge.
5. Docs edit pass: 1 cycle inline. `prose-check.mjs` and `docs-check.mjs` exit 0.
6. Scope changes: none.
