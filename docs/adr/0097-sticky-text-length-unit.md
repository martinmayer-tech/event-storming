---
title: "ADR 0097: Sticky text length unit"
summary: "The MCP sticky tools and the spec count sticky text and notes in UTF-16 code units, as the server does."
status: "proposed"
component: "agent-mcp"
version: "0.16.8"
---
# ADR-0097 - Sticky text length unit

**Feature:** 0000081-sticky-text-length-unit
**Decided by:** agent
**Date:** 2026-12-12T20:27:57Z

## Context

board-model checks sticky text and notes at 500 UTF-16 code units. The browser forms count the same unit. The MCP schemas used zod `.max(500)`, which counts code points (ADR-0079). So `add_sticky` sent 300 emoji, and the server refused them with `400 invalid-sticky`. The OpenAPI spec gave no unit.

## Decision

- The MCP text and note schemas keep `maxLength` 500 and add a check of 500 UTF-16 code units.
- Their descriptions, the OpenAPI text, and the agent guides name the unit.
- The stored-data rule stays in UTF-16 units.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Count code points in board-model | Matches chat (ADR-0079) | Changes the stored-data rule, the body cap (ADR-0029), and the browser forms | Too wide for a tool mismatch |
| Leave the server error | No change | The agent learns the limit only from a refusal | Differs from every other bad input |

## Consequences

- An agent gets an input error with no request for text the server would refuse.
- Sticky text and chat text still count in different units. The docs name each.
- agent-mcp moves to 0.16.8.

## Related ADRs

- ADR-0079 - related-to
- ADR-0029 - related-to
