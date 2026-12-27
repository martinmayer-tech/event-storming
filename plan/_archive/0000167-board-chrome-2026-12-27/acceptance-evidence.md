# Acceptance Evidence - 0000167-board-chrome

1. Checks: lint exit 0, types exit 0, archetype gates none installed. Tests passed: canvas-web 538 and e2e vitest 158. Self-corrections: 6.
   - The rail named its buttons with no space between "Add" and the kind.
   - The user menu and the share dialog sat under the side column.
   - Focus scrolled the clipped board by 3 px, which moved the canvas under the pointer.
   - axe-core caught the side panel's text mid-fade.
2. Security: no finding. See `security-report.md`.
3. Execution: `board-chrome.spec.ts` passed in Chromium against the agent's own stack, with axe-core in each state. Screenshots at 1440 px and 390 px matched the layout of `Main.dc.html`, `EmptyBoard.dc.html`, and `Share.dc.html`. CI runs every spec in three browsers.
4. Search evidence: none needed.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` and `docs-check.mjs` exit 0.
