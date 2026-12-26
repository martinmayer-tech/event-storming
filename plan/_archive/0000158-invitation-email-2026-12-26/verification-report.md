# Verification Report - 0000158-invitation-email

## Started

- The sync server suite ran with PostgreSQL, Keycloak 26.4 with the theme mounted, and Mailpit. The e2e unit suite, lint, and type checks also ran. CI runs the rehearsal, which reads the invitation subject from the server realm.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: a new person gets an invitation | Vitest against Keycloak and Mailpit | verified | The subject reads "Your invitation to EventStorming", and the text names no administrator |
| AC-2: a changed address gets a request to confirm it | Vitest against Keycloak and Mailpit, and the fake directory | verified | The subject reads "Confirm your email address for EventStorming", and the text never says invitation |
| AC-3: every realm uses the theme | Vitest on the files, Compose config, and kcadm | verified | Both realms set `emailTheme`, Compose mounts the theme, and `team-setup.sh` sets it. kcadm changed a live realm's theme |
