---
title: "Discovery - 0000082-chat-body-cap"
summary: "Raw findings before the self-check for the chat body cap."
---
# Discovery - 0000082-chat-body-cap

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000081 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #83 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.36`. sync-server `0.18.11`.
- The chat route reads at most `MAX_CHAT_BODY_BYTES` = 4096 bytes (`canvasApi.ts:93`, `canvasApi.ts:270`).
- Chat text holds 1 to 500 code points (ADR-0079).
- A probe (hunt pass 5, `chatcap.mts`) posted 500 emoji. Raw UTF-8 took 2023 bytes and got 201.
- The same text escaped as `\uXXXX` took 6023 bytes and got 400 `body-too-large`.
- The sticky routes allow 8192 bytes for the same reason (ADR-0029, `api.ts:19`).
- `openapi.yaml:28` and `interface-contract.md:267` state 4096 bytes for the chat body.
- `chat-api.test.ts:210` pads a body to about 5030 bytes and expects `body-too-large`.
- Constraining ADRs: ADR-0029 (sticky body cap), ADR-0079 (chat code points).
- Backlog: empty.
- Repo instructions: none.
