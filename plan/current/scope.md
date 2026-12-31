---
title: "Scope - Safe server operations"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.1.0"
---
# Scope - Safe server operations

**Feature:** 0000226-sre-safe-ops
**Version:** e2e 0.56.0

## In Scope

- `update.sh` with its rollback (REQ-001, ADR-0226).
- `rebuild.sh`, the rehearsal that times it, and its CI job (REQ-002, ADR-0227).
- Hourly backups, tiered retention, and the monitor's age limit (REQ-003, ADR-0228).
- The guides, the north-star limit, and the CI lanes verdict (ADR-0229).

## Out of Scope

- Updates of the proximity service, which follow its own guide
- Any schema change
- Running anything on the live server, which only the human reaches

## Deferred

- None.
