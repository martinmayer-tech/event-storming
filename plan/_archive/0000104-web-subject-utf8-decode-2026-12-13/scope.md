---
title: "Scope - Web subject UTF-8 decode"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.59"
---
# Scope - Web subject UTF-8 decode

**Feature:** 0000104-web-subject-utf8-decode
**Version:** 0.24.59

## In Scope

- The subject decode in `localStore.ts`, a test, and the contracts (REQ-001, ADR-0120).

## Out of Scope

- Moving copies saved under a Latin-1 name. Sign-out deletes them.

## Deferred

- None.
