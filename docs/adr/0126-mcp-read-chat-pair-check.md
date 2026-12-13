---
title: "ADR 0126: MCP read chat pair check"
summary: "MCP read_chat checks the x and y pair in its input schema, so a lone coordinate gets the SDK -32602 text."
status: "proposed"
component: "agent-mcp"
version: "0.16.13"
---
# ADR-0126 - MCP read chat pair check

**Feature:** 0000110-mcp-read-chat-pair-check
**Decided by:** agent
**Date:** 2026-12-13T12:32:02Z

## Context

The MCP guide and quirk Q-2 state that a bad tool input gets a text that starts `MCP error -32602: Input validation error`. `read_chat` checked the x and y pair in its handler. A lone coordinate got "Input validation error: pass x and y together" with no prefix. The agent-mcp contract stated that text, so the two docs disagreed.

## Decision

- The `read_chat` input schema is an object with a refinement that needs `x` and `y` together.
- The SDK refuses a lone coordinate with -32602, as it does for `update_sticky`.
- The agent removes the check from the handler.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Document the handler text in the guide | No code change | Hosts need a second error pattern | Hosts match one prefix for every bad input |
| Add the prefix to the handler text | Same text as the SDK | It copies SDK wording by hand | The schema already holds every other input rule |

## Consequences

- Every bad tool input gets one text prefix.
- agent-mcp moves to 0.16.13.

## Related ADRs

- ADR-0022 - related-to
- ADR-0090 - related-to
