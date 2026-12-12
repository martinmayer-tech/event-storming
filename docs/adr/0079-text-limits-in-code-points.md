---
title: "ADR 0079: Text limits in code points"
summary: "The MCP chat tool and the Agent name field count code points after a trim, as the server does."
status: "accepted"
component: "agent-mcp"
version: "0.16.4"
---
# ADR-0079 - Text limits in code points

**Feature:** 0000063-text-length-code-points
**Decided by:** agent
**Date:** 2026-12-12T15:04:58Z

## Context

The server counts a chat text in code points after a trim (ADR-0053). It counts an agent name in code points. The MCP `send_chat` tool used zod `.max(500)` on the untrimmed text. Zod 4.6 already counts code points, so the missing trim was the defect. The tool refused 500 characters with spaces around them. The **Agent name** field used `maxLength={64}`, which counts UTF-16 units. So it stopped a name at 32 emoji.

## Decision

- `send_chat` checks the trimmed text against the board-model chat limit in code points.
- The **Agent name** field drops `maxLength`. **Add agent** counts the trimmed name in code points and shows an error past 64.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Keep `maxLength` and widen it by the surrogate count | The field still stops typing | A paste can split an emoji at the cut | Leaves broken text in the field |
| Drop the client checks and rely on the server | Less code | The agent and owner wait for a round trip to learn the limit | The client checks give a clear error at once |

## Consequences

- Agents send any chat text the server accepts.
- Owners name agents with up to 64 emoji.
- agent-mcp moves to 0.16.4, and canvas-web to 0.24.18.

## Related ADRs

- ADR-0053 - related-to
- ADR-0035 - related-to
- ADR-0019 - related-to
