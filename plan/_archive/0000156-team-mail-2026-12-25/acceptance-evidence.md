# Acceptance Evidence - 0000156-team-mail

1. Checks: lint exit 0, archetype gates none installed. e2e unit: 148 passed. sync-server Keycloak tests with Mailpit: 4 passed. Rehearsal: 1 passed. Self-correction cycles: 1. The test stand-in for `docker` dropped empty arguments until it wrote each one on a line of its own.
2. Security: no critical, high, or medium finding.
3. Execution: the Keycloak steps of `team-setup.sh` ran on a Keycloak that imported the server realm from before this feature. Keycloak then sent a real set-up email to Mailpit. A password with a quote and a backslash stored without error.
4. Search evidence: `pnpm` was not on `PATH`. The run used the binaries in `node_modules/.bin`.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` and `docs-check.mjs` exit 0.
