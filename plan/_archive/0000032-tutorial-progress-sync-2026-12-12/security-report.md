---
title: "Security Report - Tutorial progress on the sync server"
summary: "Security review of the tutorial progress table, routes, and client."
status: "active"
version: "0.23.0"
---
# Security Report - Tutorial progress on the sync server

**Feature:** 0000032-tutorial-progress-sync
**Version:** 0.23.0

> This review is advisory. It makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** `sync-server`, `canvas-web`, `e2e`
**Review Scope:** code review, dependency audit, and threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | access | `sync-server` | Both routes take the subject from the verified token in `src/sync-server/src/canvasApi.ts`. No path or body names one. A non-member gets 403. | None. | mitigated |
| S-002 | low | injection | `sync-server` | The store passes every value as a query parameter in `src/sync-server/src/tutorialProgress.ts`. The record goes in as one `jsonb` parameter. | None. | mitigated |
| S-003 | medium | resource use | `sync-server` | A member may write up to 256 KiB per canvas, with no rate limit. One row per person and canvas bounds the total. | Add a per-person rate limit if abuse appears. | open, accepted |
| S-004 | low | injection | `canvas-web` | The browser parses each server record with the ADR-0044 loader in `parseProgressRecord`, which keeps known fields only | None. | mitigated |
| S-005 | low | data-exposure | `sync-server` | The record holds sticky ids, kinds, positions, the phase, event names, and a boolean. No log line holds a record. | None. | mitigated |

No critical or high finding exists.

## Injection points

- The `PUT` body is the only new server input. The shape check and the 256 KiB cap run before the store.
- The server response is the only new browser input. The loader drops unknown fields and names.

## Credential handling

- The client sends the bearer token in a header, as the other API clients do. No code logs or stores it.

## Path traversal

- No changed code reads or writes a file from a request value.

## Dependency risk

- No new library. `pnpm audit --audit-level high` found no known vulnerability.

## Data exposure

- `GET` returns only the caller's own record. Agents get 403.
- Deleting a canvas deletes its records. Sign-out clears the browser copy only, by design in ADR-0045.

## Risk register cross-reference

| Risk | Status |
|------|--------|
| R-001 another person's record | Mitigated by S-001 |
| R-002 a member fills the table | Partly mitigated by S-003 |
| R-003 out-of-order pushes | Mitigated. One call at a time, the latest last. |
| R-004 a slow server delays the first render | Mitigated. The pull stops at 2 s. |
| R-005 personal data on the server | Mitigated by S-005 |

## Top actions before production

- Watch the table size. Add a per-person rate limit if writes grow.
