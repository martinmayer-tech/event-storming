---
title: "ADR 0115: Main config check order"
summary: "The sync server checks DATABASE_URL before the TURN settings, as its contract states."
status: "accepted"
component: "sync-server"
version: "0.18.22"
---
# ADR-0115 - Main config check order

**Feature:** 0000099-main-config-check-order
**Decided by:** agent
**Date:** 2026-12-13T01:30:00Z

## Context

The sync-server contract lists the start-up checks as the issuer, the origins, `DATABASE_URL`, then TURN. `src/main.ts` checked TURN before `DATABASE_URL`. With both faults, the server wrote `turn-config-invalid`, where the contract names `storage-unavailable`. ADR-0036 added the TURN check.

## Decision

- `src/main.ts` checks `DATABASE_URL` before the TURN settings.
- The contract order stays as it is.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Change the contract to match the code | No code change | Required settings would follow an optional one | Required settings come first |
| Report every fault at once | Shows all faults in one start | Changes the one-line failure the contract defines | A larger change than the defect needs |

## Consequences

- The first failure follows the contract order.
- sync-server moves to 0.18.22.

## Related ADRs

- ADR-0036 - related-to
