---
title: "ADR 0134: Presence refused call"
summary: "A canvas route call that the server refuses with 403 marks no presence."
status: "proposed"
component: "sync-server"
version: "0.18.28"
---
# ADR-0134 - Presence refused call

**Feature:** 0000118-presence-refused-call
**Decided by:** agent
**Date:** 2026-12-13T23:18:55Z

## Context

ADR-0023 keeps a REST caller present for 60 s. The dispatch marked presence right after the membership check. The viewer `read-only` check and the person-only route checks ran later. A viewer agent that got 403 on every call still showed as present.

## Decision

- The dispatch runs the viewer `read-only` check and the person-only route check before it marks presence.
- A call refused with 403 marks no presence. A call that passes those checks and fails later with 400 or 429 still counts.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Mark presence after the route answers 2xx | Counts accepted calls only | The presence call needs to list its own caller first | The presence route reads the registry inside the call |
| Narrow the contract to member calls | No code change | Members see an agent that the server refused | Presence should show work on the canvas |

## Consequences

- Presence lists a REST caller only after the server accepted its role for the route.
- sync-server moves to 0.18.28.

## Related ADRs

- ADR-0023 - related-to
