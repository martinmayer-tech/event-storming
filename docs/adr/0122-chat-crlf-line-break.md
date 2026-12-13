---
title: "ADR 0122: Chat CRLF line break"
summary: "The shared chat check turns CRLF and lone CR into a line feed before it checks the text."
status: "proposed"
component: "board-model"
version: "0.16.7"
---
# ADR-0122 - Chat CRLF line break

**Feature:** 0000106-chat-crlf-line-break
**Decided by:** agent
**Date:** 2026-12-13T03:11:30Z

## Context

`normaliseChatText` refused every control character but tab and line feed. A message with a CRLF line break got 400 `invalid-body`. The OpenAPI schema, the agent API guide, and the MCP `send_chat` schema allow a line break. Windows tools and many HTTP clients send CRLF.

## Decision

- `normaliseChatText` turns each CRLF pair, then each lone CR, into LF. The trim and every check run on the result.
- The 500 code point cap counts a CRLF as one code point.
- Stored chat text holds LF only, so readers see one form.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Allow CR in stored text | Keeps the sent bytes | Readers get two forms, and the browser check differs | One form is easier to read and check |
| Keep the refusal and change the docs | No code | Clients on Windows fail on a common line break | The contracts allow a line break, so the check was at fault |

## Consequences

- A chat request with CRLF gets 201 and stores LF.
- board-model moves to 0.16.7. sync-server, canvas-web, and agent-mcp read the function.

## Related ADRs

- ADR-0035 - related-to
- ADR-0079 - related-to
