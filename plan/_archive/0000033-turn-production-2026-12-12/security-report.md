---
title: "Security Report - Production voice relay"
summary: "Security review of the production coturn override."
status: "active"
version: "0.24.0"
---
# Security Report - Production voice relay

**Feature:** 0000033-turn-production
**Version:** 0.24.0

> This review is advisory. It makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** Compose, `e2e`
**Review Scope:** configuration review and threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | credentials | Compose | `deploy/coturn/compose.production.yml` reads `TURN_SECRET` with `:?`, so no default secret reaches production. The repository holds no secret. | None. | mitigated |
| S-002 | low | network | Compose | coturn refuses relays to 10 private, loopback, link-local, and shared ranges. The log at start lists all 10. | None. | mitigated |
| S-003 | medium | network | Compose | The ports bind on all addresses, which a public relay needs. The host firewall decides what else reaches them. | Open only the listed ports in the firewall. The README says so. | open, accepted |
| S-004 | low | data-exposure | Compose | `docker inspect` shows the secret in the coturn arguments to anyone with Docker access on the host. | Limit Docker access on the host. | open, accepted |
| S-005 | low | credentials | Compose | The certificate folder mounts read-only | None. | mitigated |

No critical or high finding exists.

## Injection points

- The settings come from the operator's environment. Compose passes each as one argument, with no shell.

## Credential handling

- The secret lives only in the deployment environment. The sync server refuses one under 16 characters (ADR-0036).

## Path traversal

- `TURN_TLS_DIR` is the operator's own path, mounted read-only.

## Dependency risk

- No new image. coturn 4.6 stays.

## Data exposure

- coturn keeps no data. See S-004 for the arguments.

## Risk register cross-reference

| Risk | Status |
|------|--------|
| R-001 a blocklist gap | Mitigated by S-002 |
| R-002 a default secret | Mitigated by S-001 |
| R-003 port clash | Mitigated. `!override` replaced the base ports in the merged config. |
| R-004 an expired certificate | Open. The README tells the operator to renew. |

## Top actions before production

- Open only the listed ports in the firewall, and limit Docker access on the host.
