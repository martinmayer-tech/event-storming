# Acceptance Evidence - 0000204-emoji-reactions

1. Checks: eslint exit 0, types exit 0 in five packages, archetype gates none installed. Tests passed: board-model 511, agent-mcp 303, canvas-web 888, e2e vitest 173, and sync-server 598 with 115 skipped. Self-corrections: 3.
2. Security: no open finding. See `security-report.md`.
3. Execution: in the app, the picker toggles a reaction and the pill shows its count. On a hotspot and an opportunity, the pills turn with the diamond and stay inside it. A narrow actor folds five reactions into "+5". The app's SVG export and the server's PNG draw the same pills.
4. Search evidence: `emoji-reactions.spec.ts` reads the pill by its accessible name and checks the diamond pill's turn. The icon, workshop, edit, export, smooth board, and axe specs still pass in Chromium.
5. Docs edit pass: 1 cycle inline. `prose-check.mjs` and `docs-check.mjs` exit 0.
6. Scope changes: none. The server PNG draws vector marks in place of emoji, as ADR-0206 records.
