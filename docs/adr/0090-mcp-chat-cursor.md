---
title: "ADR 0090: MCP chat cursor type"
summary: "read_chat takes after as a whole number or a digit string."
status: "proposed"
component: "agent-mcp"
version: "0.16.6"
---
# ADR-0090 - MCP chat cursor type

**Feature:** 0000074-mcp-chat-cursor
**Decided by:** agent
**Date:** 2026-12-12T18:30:22Z

## Context

`read_chat` returns `cursor` as a number, and its description says to pass it back as `after` (ADR-0035). The schema took `after` only as a digit string. An agent that followed the description got an input error. `get_changes` already takes its cursor as a whole number.

## Decision

- `after` takes a whole number from 0 to 999,999,999,999,999, or a string of 1 to 15 digits.
- The tool sends the decimal string to the chat route.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Accept numbers only | Matches `get_changes` | Breaks agents that pass a string today | The string form costs nothing to keep |
| Return the cursor as a string | No schema change | Changes the result shape that hosts read | A result change breaks more callers |

## Consequences

- An agent can pass the returned cursor back unchanged.
- The bound stays at 15 digits.
- agent-mcp moves to 0.16.6.

## Related ADRs

- ADR-0035 - related-to
