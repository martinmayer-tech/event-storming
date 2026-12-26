# Acceptance Evidence - 0000158-invitation-email

1. Checks: lint exit 0, archetype gates none installed. sync-server: 472 passed and 1 skipped by design. e2e unit: 153 passed. Self-corrections: 0.
2. Security: no critical, high, or medium finding.
3. Execution: Keycloak 26.4 sent both emails to Mailpit with the new subjects and text.
4. Search evidence: the agent read Keycloak's base email messages to match the placeholders.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` and `docs-check.mjs` exit 0.
