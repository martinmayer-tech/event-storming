---
title: "ADR 0106: MCP sticky id schema case"
summary: "The MCP sticky id pattern lists both hex cases, since JSON Schema patterns carry no flags."
status: "accepted"
component: "agent-mcp"
version: "0.16.9"
---
# ADR-0106 - MCP sticky id schema case

**Feature:** 0000090-mcp-sticky-id-schema-case
**Decided by:** agent
**Date:** 2026-12-12T23:05:13Z

## Context

The agent-mcp sticky id pattern used the regex `i` flag. The JSON Schema that `tools/list` sends holds the pattern without its flag. So a host that checks arguments refused the upper-case ids that `list_stickies` returns (ADR-0077).

## Decision

- The pattern lists `0-9a-fA-F` and carries no flag.
- The SDK check and the advertised schema then accept the same ids.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Lowercase each id in `list_stickies` | One case on the wire | The REST routes return the stored key | Changes tool output |
| Use `(?i)` in the pattern | Short | ECMAScript regex has no inline flags | Invalid pattern |

## Consequences

- A host that checks arguments accepts every listed id.
- agent-mcp moves to 0.16.9.

## Related ADRs

- ADR-0022 - related-to
- ADR-0077 - related-to
