# Security Report - 0000147-production-rehearsal

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| A client can send relay traffic to the ports of the coturn container | deploy/coturn/compose.production.yml | low | Those ports are public anyway, and every other private address stays refused |

- The rehearsal makes new secrets and a new certificate authority for each run, and deletes them.
- Every rehearsal port listens on `127.0.0.1` only.

## Risk register cross-check

- R-001 (The rehearsal needs more memory than a small Docker VM has): mitigated. CI runs it too, and the README names the memory it needs.
- R-002 (The allowed address opens a path into the Docker network): mitigated. Only the address of coturn opens, and a test checks the list.

## Overall risk

Low. No critical or high finding.
