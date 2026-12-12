---
title: "ADR 0094: MCP history before bound"
summary: "get_history refuses a before above the server bound in its schema."
status: "proposed"
component: "agent-mcp"
version: "0.16.7"
---
# ADR-0094 - MCP history before bound

**Feature:** 0000078-mcp-history-before-bound
**Decided by:** agent
**Date:** 2026-12-12T19:33:50Z

## Context

`get_history` takes `before` as 1 to 19 digits. The server refuses a `before` above 9223372036854775807 with 400 `invalid-query`. The tool sent such a value, so the agent got a server error instead of an input error.

## Decision

- The schema refines `before` to refuse a value above 9223372036854775807.
- The refused call sends no request, as for other bad input (ADR-0023).
- The OpenAPI text for `before` states the bound.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| An exact regular expression for the bound | Hosts see the bound in the pattern | Long and hard to read | The refinement is clearer |
| Leave the server error | No change | The agent gets a server error for its own input | Differs from every other bad input |

## Consequences

- A `before` above the bound gets an input error with no request.
- Every `before` the server accepts still passes.
- agent-mcp moves to 0.16.7.

## Related ADRs

- ADR-0023 - related-to
