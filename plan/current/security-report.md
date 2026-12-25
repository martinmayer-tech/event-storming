# Security Report - 0000153-team-roles

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| The team client secret can change any person in the realm | `src/sync-server/src/teamConfig.ts` | medium | It lives only in the settings file. The server never logs it, and a test checks that. Keycloak can rotate it |
| A removed person's access token stays valid for up to five minutes | `src/sync-server/src/index.ts` | low | The server refuses the person's tokens for an hour after removal. A server restart in that window drops the list, but Keycloak has ended the sessions, so no new token comes |
| The service account holds `view-realm` | `deploy/keycloak/eventstorming-realm.json` | low | Keycloak masks secrets in the realm settings it shows |

- The API reads the caller's team role from Keycloak on every call, so a demotion applies at once.
- Admins can't give any team role, so they can't promote themselves or anyone else.
- Agent tokens can't call the team API.
- Log lines hold subjects and error codes, never an email or a secret.

## Risk register cross-check

- The client secret leaks: mitigated as above.
- An Admin promotes themselves: mitigated. Tests cover each refusal.
- The last Owner leaves: mitigated. The API refuses it.

## Overall risk

Medium, from the client secret. No critical or high finding.
