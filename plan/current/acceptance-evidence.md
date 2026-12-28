# Acceptance Evidence - 0000186-mcp-web-address

1. Checks: lint exit 0, types exit 0, archetype gates none installed. Tests passed: board-model 366, canvas-web 801, agent-mcp 238, e2e 173, and sync-server 522 with 115 PostgreSQL cases skipped locally. Self-corrections: 1.
2. Security: no open finding. See `security-report.md`. Tests check that no discovery or health request carries the token. They also check that the resolver refuses a file that names another domain.
3. Execution: a local nginx container and a local `vite preview` served the file. CI runs the browser spec and the production rehearsal.
4. Search evidence: none needed.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` and `docs-check.mjs` exit 0. The guide's word limit rose from 3,500 to 3,700 for the Addresses section.
6. Marker note: every RED and GREEN carries its own second.
