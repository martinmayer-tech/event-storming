---
title: "Verification Report - 0000107-mcp-send-chat-check"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000107-mcp-send-chat-check

## Started

- The hunt pass 11 probe `mcpcrlf.mts` started the sync server on the memory store and linked an MCP client with an agent token.

## Run

1. Before the fix, 665 raw code points with CRLF got -32602 from MCP and 201 from REST. Whitespace-only text and U+0001 reached the server and got 400.
2. After the fix, MCP stored the CRLF text as LF text.
3. Whitespace-only text and U+0001 got -32602 with no request.
4. The tool tests failed on the old code and pass on the fixed code.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and tool test | verified | Steps 1, 2, and 4. `src/agent-mcp/test/chat-tools.test.ts:172`. |
| REQ-001 AC-2 | Real-server probe and tool test | verified | Steps 1, 3, and 4. |
