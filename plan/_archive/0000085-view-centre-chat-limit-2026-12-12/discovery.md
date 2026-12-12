---
title: "Discovery - 0000085-view-centre-chat-limit"
summary: "Raw findings before the self-check for the view centre chat limit."
---
# Discovery - 0000085-view-centre-chat-limit

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000084 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #86 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.39`. canvas-web `0.24.28`.
- The view allows a pan offset up to `MAX_OFFSET` = 1e9 at `MIN_SCALE` = 0.1 (`viewport.ts:11`, `viewport.ts:17`).
- So the view centre can reach about 1e10 plus half the screen width, in canvas units.
- Chat points stop at `CHAT_COORDINATE_LIMIT` = 1e10 (`board-model/src/chat.ts:11`).
- `StickyScene.viewCentre()` returns the centre with no clamp (`StickyScene.tsx:450`).
- A probe (hunt pass 6, `farcentre.mts`) zoomed out and centred on a far point. The centre read x = 10000006400.
- At that centre, a chat send got 400 `invalid-body`, and a list got 400 `invalid-query`.
- `voice.ts:225` already falls back to the origin for a point outside the limit.
- Constraining ADRs: ADR-0035 (proximity chat), ADR-0080 (bounded coordinates).
- Backlog: empty.
- Repo instructions: none.
