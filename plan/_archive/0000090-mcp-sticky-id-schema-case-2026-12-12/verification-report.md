---
title: "Verification Report - 0000090-mcp-sticky-id-schema-case"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000090-mcp-sticky-id-schema-case

## Started

- The hunt pass 7 probe `mcpidcase.mts` started the sync server on the memory store and linked an MCP client in memory.
- A raw Hocuspocus provider stored a sticky under an upper-case id.

## Run

1. Old code: Ajv 8 refused the listed id against the advertised `get_sticky` schema.
2. New code: Ajv 8 accepted the listed id. The SDK call returned the sticky in both runs.
3. The tool listing test and the upper-case `get_sticky` test passed.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Ajv probe and tool listing test | verified | Steps 1 and 2. `src/agent-mcp/test/sticky-tools.test.ts:227`. |
| REQ-001 AC-2 | MCP tool test on a real server | verified | Step 3. `src/agent-mcp/test/sticky-tools.test.ts:242`. |
