---
title: "ADR 0074: MCP change feed renewal retry"
summary: "The MCP token source tells a refused grant from an unreachable provider. The change feed retries on its backoff for the second."
status: "accepted"
component: "agent-mcp"
version: "0.16.3"
---
# ADR-0074 - MCP change feed renewal retry

**Feature:** 0000058-mcp-feed-renewal-retry
**Decided by:** agent
**Date:** 2026-12-12T09:56:12Z

## Context

ADR-0034 renews the MCP token after a 4401 close or a 401 refusal. A failed renewal ended access. The source reported every failure as false, so one network failure ended the feed until the process restarted.

## Decision

- The token source gains `renewResult()`, which resolves `renewed`, `refused`, or `unreachable`.
- A token endpoint answer of 400 or 401 reads `refused`. Any other failure reads `unreachable`.
- The change feed ends access only for `refused`. For `unreachable` it waits on its reconnect backoff and connects again.
- `renew()` keeps its boolean for the API client.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Retry the renewal a fixed number of times | Bounded | A longer outage still ends the feed | The refresh token decides, not a count |
| Retry inside the token source | One place | The source would sleep inside a tool call | The feed already owns a backoff |

## Consequences

- A short provider outage no longer ends the change feed.
- A refused refresh token still ends access at once.
- agent-mcp moves to 0.16.3.

## Related ADRs

- ADR-0034 - related-to
