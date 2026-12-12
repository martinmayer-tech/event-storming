---
title: "Scope - Email lowercase length"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.38"
---
# Scope - Email lowercase length

**Feature:** 0000083-email-lowercase-length
**Version:** 0.24.38

## In Scope

- The invite route and `verifiedEmail` length checks (REQ-001, ADR-0099).
- Their tests, and the docs that state the rule.

## Out of Scope

- A wider email column. It would need a schema change for no real address.

## Deferred

- None.
