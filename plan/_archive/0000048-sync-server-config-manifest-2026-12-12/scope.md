---
title: "Scope - Sync server configuration in its manifest"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.18.3"
---
# Scope - Sync server configuration in its manifest

**Feature:** 0000048-sync-server-config-manifest
**Version:** 0.18.3

## In Scope

- The `Environment` input in the sync-server manifest and a guard test (REQ-001, ADR-0064).
- The TURN reader in the interface contract table.

## Out of Scope

- New settings, or changes to how the server reads them.
- Manifests of other components.

## Deferred

- None.
