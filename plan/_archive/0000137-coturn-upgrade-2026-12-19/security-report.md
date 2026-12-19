# Security Report - 0000137-coturn-upgrade

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| A relay can still reach the public address of another machine that the operator owns | `deploy/coturn/compose.production.yml` | low | The README asks for a `--denied-peer-ip` line for each such address. |
| Nobody is told when a newer coturn release fixes a fault | `docker-compose.yml` | low | The README asks operators to watch the releases. A pinned version keeps each change visible. |

- The quotas count relays for each TURN username, and a new credential gives a new username.
- A person can therefore pass the limit of 12 with several credentials, and the limit of 40 still holds.

## Risk register cross-check

- R-001 (A blocked range refuses a real peer): mitigated. The probe relayed to a public address and got 403 for the others.
- R-002 (The quota cuts off a person in a busy spot): accepted. Twelve relays cover six links on two TURN URLs.
- R-003 (The certificate reload stops working): mitigated. The probe replaced the certificate, and coturn served the new one.

## Overall risk

Low. No critical or high finding.
