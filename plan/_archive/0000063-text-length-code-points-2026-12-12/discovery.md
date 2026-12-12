---
title: "Discovery - 0000063-text-length-code-points"
summary: "Raw findings before the self-check for the text length fix."
---
# Discovery - 0000063-text-length-code-points

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000062 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #64 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.17`. `agent-mcp` is at `0.16.3`, and `canvas-web` at `0.24.17`.
- `normaliseChatText` in board-model trims a chat text and allows 500 code points. The sync server uses it.
- The MCP `send_chat` tool checks text with zod `.max(500)` on the untrimmed text.
- So a 500-character text with spaces around it fails in the tool, though the server accepts it.
- P3 found that zod 4.6 counts code points, so emoji text already passed. Discovery had assumed UTF-16 units.
- The sync server checks an agent name with `/^\P{Cc}{1,64}$/u`, which counts code points.
- The **Agent name** field sets `maxLength={64}`, which counts UTF-16 units. A name of 40 emoji stops at 32 emoji in the browser.
- The page already shows agent names up to 64 code points (`session.ts`, `chatApi.ts`).
- Sticky text and note limits count UTF-16 units on every side, so they agree.
- Tests: `agent-mcp/test/chat-tools.test.ts` and `canvas-web/test/share-panel.test.tsx`.
- Constraining ADRs: ADR-0035 (chat), ADR-0019 (agent tokens), ADR-0053 (chat length in code points).
- Backlog: empty.
- Repo instructions: none.
