# Acceptance Evidence - 0000202-pivotal-event-columns

1. Checks: eslint exit 0, types exit 0 in five packages, archetype gates none installed. Tests passed: board-model 478, agent-mcp 299, canvas-web 874, e2e vitest 173, and sync-server 588 with 115 skipped. Self-corrections: 1.
2. Security: no open finding. See `security-report.md`.
3. Execution: the live case test places the hotspot at the pivotal event's x, within the seeded offsets. Before the fix it landed 201 pixels to the right after a batch, and 224 after a tidy.
4. Search evidence: no e2e or rehearsal suite names a clear column or checks a pivotal event's stacks. `board-tools.test.ts` passed by chance with the old assertion, and now expects the sticky in the pivotal event's column.
5. Docs edit pass: 1 cycle inline. `prose-check.mjs` and `docs-check.mjs` exit 0.
6. Scope changes: none.
