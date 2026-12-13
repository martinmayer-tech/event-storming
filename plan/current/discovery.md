---
title: "Discovery - 0000107-mcp-send-chat-check"
summary: "Raw findings before the self-check for the MCP send chat check."
---
# Discovery - 0000107-mcp-send-chat-check

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000106 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #108 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.61`. agent-mcp `0.16.10`.
- The `send_chat` text schema (`agent-mcp/src/tools/chat.ts:47`) counts `Array.from(value.trim())` on the raw text.
- Since 0000106, the server turns CRLF into LF before it counts (`board-model/src/chat.ts:30`).
- A probe (hunt pass 11, `mcpcrlf.mts`) sent 665 raw code points, 499 once normalised. REST answered 201. MCP answered -32602.
- Whitespace-only text and text with U+0001 passed the schema and got 400 `invalid-body` from the server.
- `docs/agent-mcp.md:213` says an input that breaks a rule gets -32602 and sends no request.
- agent-mcp imports board-model from source (`exports: ./src/index.ts`).
- Backlog: empty.
- Repo instructions: none.
