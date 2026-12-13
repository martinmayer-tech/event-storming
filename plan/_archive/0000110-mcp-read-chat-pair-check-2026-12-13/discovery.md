---
title: "Discovery - 0000110-mcp-read-chat-pair-check"
summary: "Raw findings before the self-check for the MCP read_chat pair check."
---
# Discovery - 0000110-mcp-read-chat-pair-check

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000109 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #111 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.64`. agent-mcp `0.16.12`.
- `src/agent-mcp/src/tools/chat.ts:84-85` checks the x and y pair in the tool handler. It returns "Input validation error: pass x and y together" with no `MCP error -32602:` prefix.
- `docs/agent-mcp.md:224` and agent-mcp quirk Q-2 state that a bad input gets a text that starts `MCP error -32602: Input validation error`.
- `src/agent-mcp/docs/interface-contract.md:86` states the handler text, so the two docs disagree.
- `update_sticky` checks its own cross-field rule with a schema refinement, so the SDK refuses it with the standard text.
- A probe (hunt pass 12, `mcp1.mts`) sent `read_chat {"x":0}`. It got the text with no prefix.
- `src/agent-mcp/test/chat-tools.test.ts:206` accepts either text.
- Backlog: empty.
- Repo instructions: none.
