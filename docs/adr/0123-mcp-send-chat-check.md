---
title: "ADR 0123: MCP send chat check"
summary: "MCP send_chat checks text with the shared board-model chat check before any request."
status: "accepted"
component: "agent-mcp"
version: "0.16.11"
---
# ADR-0123 - MCP send chat check

**Feature:** 0000107-mcp-send-chat-check
**Decided by:** agent
**Date:** 2026-12-13T03:27:35Z

## Context

The `send_chat` schema counted code points of the raw trimmed text. Since ADR-0122, the server turns CRLF into LF first. The tool then refused CRLF text the server takes. It also sent whitespace-only text and control characters, which the server refuses. `docs/agent-mcp.md` says a bad input sends no request.

## Decision

- The `send_chat` text schema refines with `normaliseChatText(value) !== null` from board-model.
- The tool sends the text as given. The server stores the normalised form.
- The error message names each rule: 1 to 500 code points after a trim, and no control character but a line break or tab.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Copy the CR step into the tool | No import | Two copies drift, as they did before this change | One function keeps them equal |
| Send the normalised text | The body matches storage | The tool alters what the agent wrote | The server normalises anyway |

## Consequences

- The tool and the server accept the same chat text.
- agent-mcp moves to 0.16.11.

## Related ADRs

- ADR-0079 - related-to
- ADR-0122 - related-to
