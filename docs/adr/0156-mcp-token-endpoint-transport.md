---
title: "ADR 0156: MCP token endpoint transport"
summary: "The MCP server sends its refresh token to an https or loopback endpoint only, and follows no redirect."
status: "proposed"
component: "agent-mcp"
version: "0.1.0"
---
# ADR-0156 - MCP token endpoint transport

**Feature:** 0000140-mcp-token-endpoint-check
**Decided by:** agent
**Date:** 2026-12-19T23:15:18Z

## Context

The issuer must use `https` or a loopback host (ADR-0131). The token endpoint comes from a document that the provider serves, and nothing checked it.

## Decision

- `config.ts` exports `isProtectedUrl`. The settings and the token source share it.
- The token source refuses an endpoint that fails the rule, and logs `problem: insecure-endpoint`.
- Discovery and renewal use `redirect: "error"`.
- A refused endpoint reads `unreachable`, so the feed tries again on its backoff (ADR-0074).

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Require the host of the issuer | Stricter | Some providers serve tokens from another host | It would break real set-ups |
| A setting for the token endpoint | No discovery | One more variable to keep right | Discovery works once it has a check |

## Consequences

**Positive:**
- A wrong document or a redirect can no longer expose the refresh token.

**Negative:**
- A provider that redirects its discovery document needs its final issuer in the settings.
