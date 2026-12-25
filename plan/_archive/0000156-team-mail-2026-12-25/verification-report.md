# Verification Report - 0000156-team-mail

## Started

- The e2e unit suite, the Keycloak team tests with Mailpit, lint, and the production rehearsal ran on the tree. A fresh Keycloak with the server realm from before this feature also ran the Keycloak steps of `team-setup.sh`. CI runs the full suite on the pull request.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: a new person gets mail locally | Vitest against Keycloak 26.4 and Mailpit | verified | team-keycloak.test.ts: `mailSent` is true, and Mailpit holds one email with the action link |
| AC-2: a new server has the team features | Vitest and Compose | verified | server.test.ts: the secret, the SMTP settings, the realm roles and client, and the shared secret in the merged files |
| AC-3: an existing server gets the team features | The old server realm in Keycloak, and the rehearsal | verified | The script added both roles and the client, and the secret gave a token. A second run added nothing. The rehearsal made alice an Owner, who opened the team page |
| AC-4: the server sends mail | The old server realm with Mailpit, and the rehearsal | verified | Keycloak sent a set-up email to Mailpit. In the rehearsal, a person added on the team page got the email |
