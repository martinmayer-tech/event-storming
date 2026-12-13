---
title: "Discovery - 0000106-chat-crlf-line-break"
summary: "Raw findings before the self-check for the chat CRLF line break."
---
# Discovery - 0000106-chat-crlf-line-break

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000105 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #107 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.60`. board-model `0.16.6`.
- `normaliseChatText` in `board-model/src/chat.ts:21` refuses every control character but tab and line feed.
- A probe (hunt pass 10, `edges.mts`) sent "line1\r\nline2" to the chat route and got 400 `invalid-body`. "line1\nline2" got 201.
- The OpenAPI chat schema (`openapi.yaml:1415`), `docs/agent-api.md:276`, and the MCP `send_chat` schema say "no control character except a line break or tab".
- Windows tools and HTTP clients often send CRLF line breaks.
- `board-model/test/chat.test.ts:33` expects "cr\rtext" to give null. No ADR records that choice.
- The sync server stores the normalised text (`sync-server/src/chat.ts:111`). canvas-web checks a received message with `normaliseChatText(text) === text` (`chatApi.ts:74`).
- Backlog: empty.
- Repo instructions: none.
