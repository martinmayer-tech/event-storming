# Security Report - 0000151-ovhcloud-server

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| The API key can order and pay | deploy/ovh/README.md | low | The guide asks for a key that lasts one day, and for its deletion |
| OVHcloud sends a first password by email | deploy/ovh/README.md | low | The person changes it at once, and `prepare.sh` then refuses every password |

- SSH is open to every address by default, with keys only and a limit on attempts. One argument restricts it to a small range.
- The app needs no port that the script closes, because Docker opens its ports past `ufw`.

## Risk register cross-check

- R-001 (A person locks themselves out): mitigated. The script needs a key first, and asks for a check in a second window.
- R-002 (A plan cancels the server): mitigated. Terraform refuses to delete it and ignores changes to the order.

## Overall risk

Low. No critical or high finding.
