---
title: "Scope - coturn certificate renewal"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.73"
---
# Scope - coturn certificate renewal

**Feature:** 0000121-coturn-certificate-renewal
**Version:** 0.24.73

## In Scope

- The reload service, its test, and the docs (REQ-001, ADR-0136).

## Out of Scope

- Issuing certificates, such as an ACME client. The operator keeps the issuer of their choice.

## Deferred

- None.
