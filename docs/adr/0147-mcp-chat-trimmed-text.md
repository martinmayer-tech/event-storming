---
title: "ADR 0147: MCP chat trimmed text"
summary: "send_chat posts the normalised text that its schema checked."
status: "accepted"
component: "agent-mcp"
version: "0.1.0"
---
# ADR-0147 - MCP chat trimmed text

**Feature:** 0000132-mcp-chat-trimmed-text
**Decided by:** agent
**Date:** 2026-12-18T02:04:33Z

## Context

The `send_chat` schema checks the text after `normaliseChatText` trims it (ADR-0123). The tool then posts the raw text. Padded text can pass the 8,192-byte chat body cap (ADR-0098), so the server refuses input the schema accepted.

## Decision

- `send_chat` posts the output of `normaliseChatText`. The server applies the same function, so the stored text stays the same (ADR-0122).

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Cap raw bytes in the schema | Posts the text as given | Refuses padded text the server would store | The agent gets a needless refusal |
| Leave it | No change | The schema and the API disagree | The review found it |

## Consequences

**Positive:**
- Text the schema accepts fits the body cap.

**Negative:**
- The request holds line feeds where the agent sent CRLF.
