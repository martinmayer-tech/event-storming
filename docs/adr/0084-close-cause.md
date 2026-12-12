---
title: "ADR 0084: Close cause"
summary: "A same-role re-invite closes nothing, and a role change closes Yjs connections but not event streams."
status: "proposed"
component: "sync-server"
version: "0.18.7"
---
# ADR-0084 - Close cause

**Feature:** 0000068-reinvite-keeps-streams
**Decided by:** agent
**Date:** 2026-12-12T16:46:58Z

## Context

`putInvite` reported a role change for any member match, even with the same role. The route then closed every connection of that member. The event stream listener closed each stream with 4401 `access-changed`. The MCP feed reads 4401 as lost access (ADR-0034), so a harmless re-invite ended an agent's feed.

## Decision

- `putInvite` returns `unchanged` when the member already holds the role. The route closes nothing.
- `closeConnections` takes a cause: `access-lost` by default, or `role-changed`.
- A role change closes the member's Yjs connections, so they reconnect with the new role.
- The event stream listener closes streams only for `access-lost`. Editors and viewers get the same stream content.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Let the MCP feed reconnect after a 4401 | Covers every cause | Changes ADR-0034, and the feed would retry after a real revocation | The server knows the cause, so it can skip the close |
| Close streams with a new code on a role change | Clients learn of the change | Every stream client must handle a new code | The stream content does not change with the role |

## Consequences

- A same-role re-invite leaves the member's session alone.
- A role change keeps event streams and the MCP feed open.
- A stream that opens during a role change may still close through the access version check.
- sync-server moves to 0.18.7.

## Related ADRs

- ADR-0014 - related-to
- ADR-0021 - related-to
- ADR-0034 - related-to
