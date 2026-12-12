---
title: "Security Report - 0000042-coturn-start-argument"
summary: "Security review of the coturn start argument change."
---
# Security Report - 0000042-coturn-start-argument

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| coturn reads a configuration file path from the command | `docker-compose.yml:72`, `deploy/coturn/compose.production.yml:15` | Low | The path is `/dev/null`, which holds no settings. Every setting stays on the command line. |

## Areas checked

- Injection points: none. The change adds two fixed arguments.
- Credential handling: no change. `TURN_SECRET` still comes from the environment, and the production file still gives it no default.
- Path traversal: none. The path never changes.
- Dependency risk: none. The image tag stays at `coturn/coturn:4.6`.
- Data exposure: none. The private peer blocklist and the loopback bindings of the base file stay as they were.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001 (a later image reads `/dev/null` differently): open, low. The tag stays at 4.6, and the file test guards the arguments.
- R-002 (coturn reads an unset setting from a file): mitigated. The STUN check and the TLS start both matched the command line.
