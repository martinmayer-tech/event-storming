---
title: "Security Report - 0000099-main-config-check-order"
summary: "Security review of the start-up check order change."
---
# Security Report - 0000099-main-config-check-order

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| None new. The change moves one check and keeps every check. | `src/sync-server/src/main.ts:27` | Low | The TURN reason still never holds the secret |

## Areas checked

- Injection points: none. The checks read environment variables only.
- Credential handling: the TURN secret and the connection string stay out of every stderr line.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: accepted. The contract already states the new order.
