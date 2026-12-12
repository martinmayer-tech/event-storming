---
title: "Discovery - 0000074-mcp-chat-cursor"
summary: "Raw findings before the self-check for the MCP chat cursor fix."
---
# Discovery - 0000074-mcp-chat-cursor

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000073 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #75 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.28`. agent-mcp `0.16.5`.
- A scratch probe ran a real sync server on the memory store and an MCP client over an in-memory transport:
  - `send_chat` posted one message, and `read_chat` returned `"cursor":1`, a number.
  - `read_chat` with `after: 1` failed with "Invalid input: expected string, received number at after".
- `read_chat` (`chat.ts:71`) declares `after` as a string of 1 to 15 digits.
- `get_changes` (`changes.ts:23`) takes its `after` as a non-negative integer.
- The tool description tells the agent to pass `cursor` as `after`.
- Tests: `agent-mcp/test/chat-tools.test.ts` passes `after: "1"` only.
- Constraining ADRs: ADR-0035 (chat tools).
- Backlog: empty.
- Repo instructions: none.
