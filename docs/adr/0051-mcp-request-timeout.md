---
title: "ADR 0051: MCP request timeout"
summary: "A REST call of the MCP API client that runs past 30 s fails with the tool error 0 timeout."
status: "proposed"
component: "agent-mcp"
version: "0.16.2"
---
# ADR-0051 - MCP request timeout

**Feature:** 0000037-mcp-request-timeout
**Decided by:** agent
**Date:** 2026-12-12T03:43:46Z

## Context

The MCP API client calls `fetch` with no signal (ADR-0022). A sync server that accepts a request and never answers holds the tool call open. The agent then waits forever. The token source already limits each provider call to 10 s (ADR-0034). The largest REST call is a canvas import of up to 5 MiB.

## Decision

- Each REST call and its body read share one `AbortSignal.timeout` of 30 s.
- A call that runs past the limit rejects with `ApiError(0, "timeout")`. Other network failures keep `0 unreachable`.
- A renewal retry after a 401 gets a fresh limit.
- The client makes no automatic retry. The agent decides whether to retry.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| 10 s, as the token source | One value across the server | A 5 MiB import on a slow link may need longer | Imports need more room |
| A setting for the limit | Operators tune it | One more variable to document and check | No case needs it yet |
| Retry once on timeout | Hides a short stall | A write may apply twice | The agent can read the canvas and decide |

## Consequences

**Positive:**
- A stalled server costs an agent at most 30 s per tool call.

**Negative:**
- A write that times out may still apply on the server.

## Related ADRs

- ADR-0022 - related-to
- ADR-0034 - related-to
