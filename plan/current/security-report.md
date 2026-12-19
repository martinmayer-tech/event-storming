# Security Report - 0000136-production-compose-split

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| An operator can still choose a weak database password | `deploy/coturn/compose.production.yml` | low | Compose publishes no PostgreSQL port, and the README asks for a random value. |
| The web ports serve plain HTTP on the loopback address | `docker-compose.yml` | low | The README asks for a reverse proxy with TLS. |

- Compose names a missing setting and never prints a value.

## Risk register cross-check

- R-001 (An operator with a running set-up meets new required settings): mitigated. Compose names each missing setting, and the README lists all nine.
- R-002 (A new database password does not match an existing volume): mitigated. The README names `ALTER USER` for an older volume.

## Overall risk

Low. No critical or high finding.
