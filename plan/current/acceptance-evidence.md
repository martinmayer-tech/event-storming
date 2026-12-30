# Acceptance Evidence - 0000211-rename-agent-tokens

This run holds 0000211, 0000212, and 0000213. 0000214 adds its own lines below.

1. Checks: eslint and tsc exit 0 in each package. Unit suites: agent-mcp 322 of 322, board-model 576 of 576, and canvas-web 969 of 970. The one canvas-web failure is a snapshot test that passes alone and on main. Self-corrections: 2.
2. Security: no open finding. See `security-report.md`.
3. Execution: Playwright against a local build renamed a token in the Share panel. The agent's sticky then read the new name, and the secret still worked. Axe-core found no blocking issue on the rename form.
4. Execution: the screenshots show the rename form, a renamed token, and a long name clipped on an event and on a hotspot diamond. They also show Chat and Voice unavailable at 370 px and on desktop, and the version in the board menu.
5. Search evidence: `author-clip.test.ts`, `token-renewal.test.tsx`, `agent-api.test.ts`, `chat-panel.test.tsx`, `version.test.ts`, and `app-version.test.tsx`.
6. Docs edit pass: 1 cycle inline. `prose-check.mjs` and `docs-check.mjs` exit 0.
7. Scope changes: the coordinator added 0000212 and 0000213 to the run after it started. The top bar's agent chip also clips a long name, since a renamed agent wrapped the bar.
