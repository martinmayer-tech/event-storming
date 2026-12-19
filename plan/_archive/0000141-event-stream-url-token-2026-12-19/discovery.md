---
title: "Discovery - 0000141-event-stream-url-token"
summary: "Raw findings before the self-check for Event stream token outside the URL."
---
# Discovery - 0000141-event-stream-url-token

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000141-event-stream-url-token` at `origin/main` after PR #143 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.92`.
- `src/sync-server/src/events.ts` reads the token from the header, or else from `?token=` (SS-R17).
- Proxies and servers often write the query string to their logs.
- A search found no client in this repository that uses `?token=`. The MCP server sends the header.
- A browser cannot set a header on a WebSocket, but it can send a list of subprotocols, which travel in a header.
- `ws` echoes the first subprotocol by default, so the server must choose the name that holds no token.
- Backlog: pulled in 0000141. The other entries serve later rows.
- Repo instructions: none.
