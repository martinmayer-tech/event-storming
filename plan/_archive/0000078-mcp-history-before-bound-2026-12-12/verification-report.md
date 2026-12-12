---
title: "Verification Report - 0000078-mcp-history-before-bound"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000078-mcp-history-before-bound

## Started

- A scratch tsx probe started the sync server on the memory store with local test keys.
- It issued an editor agent token and linked an SDK client to the real MCP server over an in-memory transport.
- The agent added one sticky, so the history held entry 1.

## Run

1. New code: `get_history` with `before` "9223372036854775808" and "9999999999999999999" returned an input validation error. The message named the bound.
2. New code: `before` "9223372036854775807" returned entry 1 from the server.
3. Old code: both large values reached the server, which answered 400 `invalid-query`.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and tool test | verified | Steps 1 and 3. `src/agent-mcp/test/activity-tools.test.ts:223`. |
| REQ-001 AC-2 | Real-server probe and tool test | verified | Step 2. `src/agent-mcp/test/activity-tools.test.ts:232`. |
