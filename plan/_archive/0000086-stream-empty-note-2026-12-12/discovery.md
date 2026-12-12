---
title: "Discovery - 0000086-stream-empty-note"
summary: "Raw findings before the self-check for the stream empty note."
---
# Discovery - 0000086-stream-empty-note

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000085 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #87 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.40`. sync-server `0.18.14`.
- `readSticky` in `events.ts:154` copies the sticky map as it stands, including a `note` of `""`.
- board-model `readSticky` (`index.ts:260`) drops an empty or non-string note, so `GET /stickies` and export omit it.
- The OpenAPI `Sticky.note` reads "Present only when the sticky holds a non-empty note".
- The update check accepts `note: ""` from a Yjs writer (`schema.ts:106`).
- A probe (hunt pass 6, `notempty.mts`) wrote such a sticky over Yjs. `sticky.added` carried `note: ""`. The sticky route and export omitted it.
- MCP `get_changes` passes the event on unchanged.
- Constraining ADRs: ADR-0021 (event stream), ADR-0024 (notes).
- Backlog: empty.
- Repo instructions: none.
