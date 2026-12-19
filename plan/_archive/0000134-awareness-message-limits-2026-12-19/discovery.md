---
title: "Discovery - 0000134-awareness-message-limits"
summary: "Raw findings before the self-check for Awareness message limits."
---
# Discovery - 0000134-awareness-message-limits

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000134-awareness-message-limits` at `origin/main` after PR #136 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.85`.
- `createSyncServer` sets no `beforeHandleAwareness` hook, so Hocuspocus stores and relays awareness state of any shape.
- The only cap is the 16 MiB message cap. Viewers and agents can send awareness state too.
- A connection can send state for any client id, and can remove the state of another client.
- `canvas-web` writes the `heartbeat` field only, every 4 s, and needs the echo (ADR-0016).
- The provider renews its own state every 15 s. It also sends a removal for a peer that timed out.
- Backlog: pulled in 0000134. The other entries serve later rows.
- Repo instructions: none.
