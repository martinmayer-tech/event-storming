# Security Report - 0000156-team-mail

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| Keycloak stores the SMTP password in its database, and the backups hold it | `deploy/server/team-setup.sh` | low | The backups are encrypted off the server. Keycloak masks the password when it shows the settings |
| Mailpit takes any mail without a sign-in | `docker-compose.yml` | low | It runs only in the local stack, listens on `127.0.0.1`, and the production file removes it. A test checks that |

- `team-setup.sh` passes the client secret and the SMTP password on its input, never as arguments. A test checks the arguments.
- The script refuses a user name or a mail setting with any character outside its pattern.
- The script writes the settings file with mode 600, and keeps every other line.

## Risk register cross-check

- A secret shows in a process list: mitigated as above.
- The script breaks a live realm: mitigated. It only adds what is missing, and it ran twice on the old realm with no change the second time.

## Overall risk

Low. No critical, high, or medium finding.
