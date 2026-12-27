# Acceptance Evidence - 0000169-icon-buttons

1. Checks: lint exit 0, types exit 0, archetype gates none installed. Tests passed: canvas-web 587 and e2e vitest 158. Self-corrections: 2.
   - The keyboard spec's board shot caught a tooltip, and now hides it.
   - The card link read its words with no space between them. Spaces now keep them apart.
2. Security: no finding. See `security-report.md`.
3. Execution: `icon-buttons.spec.ts` passed in Chromium against the agent's own stack, with axe-core in five states. Screenshots of the board, the share dialog, the home page, and the team page show the icons, the tooltip, and the name field. CI runs every spec in three browsers and the frame-time gate.
4. Search evidence: none needed.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` and `docs-check.mjs` exit 0.
