---
title: "Scope - Production voice relay"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.0"
---
# Scope - Production voice relay

**Feature:** 0000033-turn-production
**Version:** 0.24.0

## In Scope

- `deploy/coturn/compose.production.yml` with its required settings (REQ-001, REQ-002, ADR-0046).
- TLS on 5349 and the private peer blocklist (REQ-001).
- A README section for operators.

## Out of Scope

- Certificate issue and renewal (story map gap).
- Hosting, DNS, and firewall setup.

## Deferred

- None.
