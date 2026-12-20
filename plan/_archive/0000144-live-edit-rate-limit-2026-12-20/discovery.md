---
title: "Discovery - 0000144-live-edit-rate-limit"
summary: "Raw findings before the self-check for Limit on live edits."
---
# Discovery - 0000144-live-edit-rate-limit

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000144-live-edit-rate-limit` at `origin/main` after PR #149 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.95`.
- No limit covered `beforeHandleMessage`. Awareness has 20 updates and voice 100 messages in 10 s.
- Hocuspocus runs the messages of one connection in turn and waits for the `beforeHandleMessage` hook.
- The socket that Hocuspocus hands to a hook passes `pause()` on to the `ws` socket.
- Hocuspocus already caps messages that arrive before sign-in at 1,000.
- The load test signs in 50 browsers as one person, which costs about 600 messages at once.
- Backlog: pulled in 0000144. The other entries serve later rows.
- Repo instructions: none.
