# Security Report - 0000158-invitation-email

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| The theme files reach the Keycloak container | `docker-compose.yml`, `compose.server.yml` | low | Both mounts are read-only, and the theme holds text only |

- The verify-email call takes the same client and redirect address as the invitation, so the link returns to the app.

## Overall risk

Low. No critical, high, or medium finding.
