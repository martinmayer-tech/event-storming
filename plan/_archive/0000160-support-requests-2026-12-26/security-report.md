# Security Report - 0000160-support-requests

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| Request text reaches an email | `src/sync-server/src/mailer.ts` | low | The body goes as base64, and a subject or address with a line break is refused, so text can't add headers |
| The SMTP password sits in the container's settings | `deploy/server/compose.server.yml` | low | The same `.env` already holds it for Keycloak. The server never logs it |
| Approval changes an Owner | `src/sync-server/src/support.ts` | low | Only a person with shell access to the server can run the script, and it checks the request again first |

## Overall risk

Low. No critical, high, or medium finding.
