---
title: "Discovery - 0000132-mcp-chat-trimmed-text"
summary: "Raw findings before the self-check for mcp chat trimmed text."
---
# Discovery - 0000132-mcp-chat-trimmed-text

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000131 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` at `origin/main` after PR #132 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.83`. agent-mcp `0.16.16`.
- The ninth-goal code review found the defect. Probe `chatpad.test.ts`: `"a"` plus 9,000 spaces passes the schema, which trims first.
- `send_chat` posts the raw text. The body is 9,024 bytes, over the 8,192-byte chat cap (ADR-0098), so the server answers 400 `body-too-large`.
- `src/agent-mcp/src/tools/chat.ts:60` sends `text` as given.
- Backlog: empty.
- Repo instructions: none.
