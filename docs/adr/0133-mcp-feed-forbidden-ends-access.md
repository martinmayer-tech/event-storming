---
title: "ADR 0133: MCP feed forbidden ends access"
summary: "A 403 forbidden refusal of the change feed ends access at once."
status: "accepted"
component: "agent-mcp"
version: "0.16.15"
---
# ADR-0133 - MCP feed forbidden ends access

**Feature:** 0000117-mcp-feed-forbidden-ends-access
**Decided by:** agent
**Date:** 2026-12-13T14:45:58Z

## Context

ADR-0022 ends access after a 4401 close or a 401 `invalid-token` refusal. The sync server refuses the event stream with 403 `forbidden` when the caller holds no role on the canvas. The feed retried that refusal on the backoff with no end, so `get_changes` answered empty pages for good.

## Decision

- A refused upgrade with 403 `forbidden` ends access at once. The feed logs `access-lost` with code 403.
- The feed tries no renewal first. A renewed token holds the same subject, so it cannot restore membership.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Renew once, then end access | Matches the 401 path | The renewal never changes the role | It costs a grant for no gain |
| Keep retrying with backoff | The feed resumes if the owner invites the member again | `get_changes` hides the loss | ADR-0022 promises `401 access-lost` |

## Consequences

- `get_changes` reports a removed member as `401 access-lost`.
- agent-mcp moves to 0.16.15.

## Related ADRs

- ADR-0022 - related-to
- ADR-0034 - related-to
- ADR-0074 - related-to
