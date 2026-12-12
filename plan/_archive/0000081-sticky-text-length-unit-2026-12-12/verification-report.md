---
title: "Verification Report - 0000081-sticky-text-length-unit"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000081-sticky-text-length-unit

## Started

- The hunt pass 5 probe started the sync server on the memory store and linked an SDK client to the real MCP server.
- It read the listed `add_sticky` schema, then added stickies of 250 and 300 emoji.

## Run

1. Old code: 300 emoji passed the schema and reached the server, which answered `400 invalid-sticky`.
2. New code: 300 emoji got an input validation error, and the schema description named UTF-16 code units.
3. New code: 250 emoji stored, as before.
4. Tool tests counted requests: the refused text and note sent none.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and tool test | verified | Steps 1, 2, and 4. `src/agent-mcp/test/sticky-tools.test.ts:161`. |
| REQ-001 AC-2 | Real-server probe and tool test | verified | Step 3. `src/agent-mcp/test/sticky-tools.test.ts:180`. |
