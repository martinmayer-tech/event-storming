---
title: "ADR 0131: MCP URL query fragment"
summary: "The MCP config refuses a base URL with a query, a fragment, or user info."
status: "proposed"
component: "agent-mcp"
version: "0.16.14"
---
# ADR-0131 - MCP URL query fragment

**Feature:** 0000115-mcp-url-query-fragment
**Decided by:** agent
**Date:** 2026-12-13T14:10:51Z

## Context

The MCP client joins each API path to the base URL as a string. A query or fragment in the base URL lands before the path, so every call reaches the wrong route. `ws` throws on a fragment at start, so the process prints a stack trace. Node `fetch` refuses a URL with user info.

## Decision

- `urlSchema` refuses a value that holds `?` or `#`, or a URL with user info.
- `EVENT_STORMING_URL` and `EVENT_STORMING_OIDC_ISSUER` fail with the one-line config error (ADR-0048).

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Join paths with the `URL` API and keep the query | Accepts more values | The server reads no base URL query | A query has no use here |
| Drop the query and fragment in silence | No start failure | The operator never learns the value was wrong | A clear error suits a config check |

## Consequences

- Every accepted base URL works for REST and the event stream.
- agent-mcp moves to 0.16.14.

## Related ADRs

- ADR-0048 - related-to
