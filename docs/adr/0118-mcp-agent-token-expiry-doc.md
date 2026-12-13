---
title: "ADR 0118: MCP agent token expiry doc"
summary: "The MCP guide states that an agent token expires, and the agent doc guard keeps the days in step with the code."
status: "proposed"
component: "e2e"
version: "0.24.5"
---
# ADR-0118 - MCP agent token expiry doc

**Feature:** 0000102-mcp-agent-token-expiry-doc
**Decided by:** agent
**Date:** 2026-12-13T02:16:18Z

## Context

The MCP guide said an agent token never expires. ADR-0019 gives each agent token an expiry, 90 days by default and 365 at most. The server then answers 401 `invalid-token`. The agent API guide already states the days.

## Decision

- The MCP guide states that an agent token lasts 90 days by default, 365 at most, and that the owner then issues a new one.
- The guard in `src/e2e/repo/agent-doc-limits.test.ts` (ADR-0117) reads the days from `src/sync-server/src/agentTokens.ts` and checks the guide.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Link to the agent API guide only | No repeated numbers | The reader of the renewal paragraph still misses the expiry | The paragraph is where the reader looks |
| Fix the text with no guard | Smaller change | The claim can drift again | A guard costs one test |

## Consequences

- The MCP guide and the code state one expiry.
- e2e moves to 0.24.5.

## Related ADRs

- ADR-0019 - related-to
- ADR-0117 - related-to
