---
title: "Scope - coturn start argument"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.1"
---
# Scope - coturn start argument

**Feature:** 0000042-coturn-start-argument
**Version:** 0.24.1

## In Scope

- The coturn configuration argument in both Compose files, a file test, and docs (REQ-001, ADR-0057).

## Out of Scope

- Other coturn warnings, such as the pid file path and the missing default certificate.
- A coturn image upgrade.

## Deferred

- None.
