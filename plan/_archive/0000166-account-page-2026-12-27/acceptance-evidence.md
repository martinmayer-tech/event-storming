# Acceptance Evidence - 0000166-account-page

1. Checks: lint exit 0, types exit 0, archetype gates none installed. Tests passed: sync-server 558 with 4 skipped, with PostgreSQL and Keycloak. canvas-web 510, and e2e vitest 158. Self-corrections: 3.
   - Two email change tests compared the pending change with `toEqual` and lacked the new `needsConfirm` field.
   - The coverage guard found no rows for the three new test files.
   - A Member's own email change sent no notice to the old address. It now does, with a block link.
2. Security: one gap found and closed. See `security-report.md`.
3. Execution: `account.spec.ts` passed in Chromium against the agent's own stack. That held Keycloak on port 58080, a sync server on port 51234, and the built page on port 5180. The change-password round trip reached **Set your password**, and **Cancel** came back to the page. Screenshots at 1440 px and 375 px matched `Account.dc.html`. CI runs the spec in three browsers.
4. Search evidence: none needed.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` and `docs-check.mjs` exit 0.
