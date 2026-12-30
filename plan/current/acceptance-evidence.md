# Acceptance Evidence - 0000205-formats-that-guide

1. Checks: eslint exit 0, types exit 0 in five packages, archetype gates none installed. Tests passed: board-model 536, agent-mcp 313, canvas-web 895, e2e vitest 173, and sync-server 598 with 115 skipped. Self-corrections: 3.
2. Security: no open finding. See `security-report.md`.
3. Execution: in the app, the Guide panel shows each format's legend, steps, and hints, and follows a format switch. Ticking every Big Picture step offers Process Modelling, and the press switches it. An aggregate on a Big Picture board reads "Not in Big Picture" in its edit menu.
4. Search evidence: `format-guide.spec.ts` drives the guide by keyboard and checks axe-core. Ten nearby specs still pass in Chromium, from the board chrome to the tutorial. One voice step case fails, and it fails on main too.
5. Docs edit pass: 1 cycle inline. `prose-check.mjs` and `docs-check.mjs` exit 0.
6. Scope changes: none. The Big Picture guide leaves out three facilitator steps that leave no mark on the board, as ADR-0207 records.
