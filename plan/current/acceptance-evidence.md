# Acceptance Evidence - 0000194-export-images

1. Checks: eslint exit 0, types exit 0 in five packages, archetype gates none installed. Tests passed: board-model 467, agent-mcp 297, canvas-web 874, e2e vitest 173, and sync-server 588 with 115 skipped. Self-corrections: 4.
2. Security: no open finding. See `security-report.md`.
3. Execution: Playwright exported an SVG and a PNG from the board menu in local Chromium. A screenshot run also fetched the server image with a viewer agent token, and the pictures match the board.
4. Search evidence: the e2e and rehearsal suites name **Export JSON** by role, so the new menu button breaks no locator. Two specs named the old `stickyStyles.ts` path in a comment, and now name the new one.
5. Docs edit pass: 2 cycles inline. `prose-check.mjs` and `docs-check.mjs` exit 0.
6. Scope changes: roadmap row 0000197 ships in the same PR, since both rows use the one renderer.
