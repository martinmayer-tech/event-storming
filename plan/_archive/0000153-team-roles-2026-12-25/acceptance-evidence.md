# Acceptance Evidence - 0000153-team-roles

1. Checks: lint exit 0, typecheck exit 0, archetype gates none installed. sync-server: 462 passed and 1 skipped by design, with PostgreSQL and Keycloak. e2e unit: 138 passed. Self-correction cycles: 2. A wrong token in one test proved nothing until the type check caught it, and the realm needed `view-realm`.
2. Security: no critical or high finding. One medium finding remains, the client secret, and the settings file guards it.
3. Execution: the team API added, changed, removed, and restored a person in a real Keycloak 26.4.
4. Search evidence: `pnpm` was not on `PATH`. The run used the binaries in `node_modules/.bin`.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` and `docs-check.mjs` exit 0.
