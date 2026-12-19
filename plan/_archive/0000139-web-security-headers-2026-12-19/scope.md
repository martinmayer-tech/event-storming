---
title: "Scope - Browser security headers"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.91"
---
# Scope - Browser security headers

**Feature:** 0000139-web-security-headers
**Version:** 0.24.91

## In Scope

- the headers, the module that builds them, and the tests (REQ-001, ADR-0155).

## Out of Scope

- HSTS, which the TLS proxy sends, and a violation report endpoint

## Deferred

- None.
