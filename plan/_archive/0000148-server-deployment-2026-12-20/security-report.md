# Security Report - 0000148-server-deployment

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| The sign-in service is public | deploy/server/Caddyfile | low | One realm only, no registration, and limits on password guesses |
| The settings file holds every password in plain text | deploy/server/setup.sh | low | Only its owner can read it, Git ignores it, and the guide sends a copy to a password manager |

- `setup.sh` first accepted a domain with a second line, which could add a setting. A test found it, and the script now refuses it.
- `add-user.sh` passes the password through standard input, so no process list shows it.

## Risk register cross-check

- R-001 (A lost server takes its backups with it): mitigated. The guide tells the person to copy them to another machine.
- R-002 (A failed certificate stops the start): mitigated. The guide names the usual causes and the log to read.

## Overall risk

Low. No critical or high finding.
