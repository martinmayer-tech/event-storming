---
title: "Discovery - 0000076-catch-up-token"
summary: "Raw findings before the self-check for the catch-up token fix."
---
# Discovery - 0000076-catch-up-token

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000075 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #77 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.30`. canvas-web `0.24.24`.
- Hunt pass 4 ran a jsdom probe with the real sync server on the memory store, the real `startAuth`, and `ChatPanel`:
  - The token lasted 33 s. The link dropped, and an agent sent a message.
  - After 34.5 s the link returned. The panel showed only the message from before the outage.
  - The server refused the catch-up with `invalid-token`, and it held both messages.
- `main.tsx:89` to `:107` give each REST client `auth.currentAccessToken()`. It returns the cached token and never renews it.
- `auth.getAccessToken()` renews when the token has under 30 s left, and concurrent calls share one renewal.
- The Yjs provider already uses `getAccessToken`. The REST clients for share, history, chat, voice, and tutorial progress do not.
- `ChatPanel` and `HistoryPanel` start a catch-up on status `connected` and drop its error.
- Constraining ADRs: ADR-0062 (sign-in), ADR-0073 (renewal).
- Backlog: empty.
- Repo instructions: none.
