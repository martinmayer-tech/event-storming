# Verification Report - 0000161-owner-email-change

## Started

- The sync server suite ran with PostgreSQL, Keycloak 26.4, and Mailpit. The canvas-web suite, the e2e unit suite, lint, and type checks also ran.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: an Owner renames another Owner | Vitest on the API and the page | verified | A name change answers 200, and a role change answers 403 |
| AC-2: a new address waits and mails the old one | Vitest with a fake mailer and clock | verified | PATCH answers 202, and the mail to the old address holds the new address, the date, and the link |
| AC-3: the link blocks the change | Vitest on the API and the block page | verified | The right token answers 200, and a used or unknown token answers 404 |
| AC-4: the change applies after three days | Vitest with a fake clock | verified | Nothing changes before three days. After that the address changes and turns unverified |
