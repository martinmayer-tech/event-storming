# Acceptance Evidence - 0000206-live-cursors-and-locks

1. Checks: eslint exit 0, types exit 0 in five packages, archetype gates none installed. Tests passed: board-model 561, agent-mcp 317, canvas-web 921, e2e vitest 173, and sync-server 609 with 115 skipped. Self-corrections: 8.
2. Security: no open finding. See `security-report.md`.
3. Execution: with alice and bob on one board, alice sees bob's cursor with his name. While bob types on a sticky, alice sees its outline with a lock mark and his name. Her edit menu and her Stickies list say "Locked: bob is editing this sticky". A drag shows the same outline.
4. Search evidence: `live-cursors.spec.ts` shows a cursor, an outline, and a refused edit across two browser contexts, with axe-core. The edit, keyboard, multi-select, smooth board, two-client, and shared-changes specs still pass in Chromium.
5. Docs edit pass: 1 cycle inline. `prose-check.mjs` and `docs-check.mjs` exit 0.
6. Scope changes: another tab of the same person never locks the first, as with the holder's own REST calls.
