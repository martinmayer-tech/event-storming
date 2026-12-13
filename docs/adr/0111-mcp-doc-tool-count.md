---
title: "ADR 0111: MCP doc tool count"
summary: "A docs test checks each stated MCP tool count against the tool list, so a new tool cannot leave a stale count."
status: "proposed"
component: "agent-mcp"
version: "0.16.10"
---
# ADR-0111 - MCP doc tool count

**Feature:** 0000095-mcp-doc-tool-count
**Decided by:** agent
**Date:** 2026-12-13T00:25:03Z

## Context

The server lists 14 tools. The setup page and the README still said 12, from before the chat tools of ADR-0035. The docs test checked that the page names each tool, but no test read a stated count.

## Decision

- `README.md`, `docs/agent-mcp.md`, `interface-contract.md`, and `test-coverage.md` state 14 tools. The README and the scope name the chat tools.
- `test/docs.test.ts` reads each "N tools" claim in those docs and checks N against the test's tool list.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Drop the numbers from the docs | No count to update | A reader loses a quick check that the host shows every tool | A test keeps the number true |
| Fix the text only | Smallest change | The next tool can leave the same gap | The count drifted once already |

## Consequences

- A new tool fails the docs test until each count claim changes.
- agent-mcp moves to 0.16.10.

## Related ADRs

- ADR-0035 - related-to
