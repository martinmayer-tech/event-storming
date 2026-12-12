---
title: "Discovery - 0000060-chat-seq-reset-after-restart"
summary: "Raw findings before the self-check for the chat reset after a server restart."
---
# Discovery - 0000060-chat-seq-reset-after-restart

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000059 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #61 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.14`. `canvas-web` is at `0.24.12`.
- `sync-server/src/chat.ts` keeps chat in memory. After a restart, each canvas starts again at `seq` 1.
- The server already reads an `after` above its latest `seq` as 0, so a catch-up after a restart lists every new message.
- `ChatPanel.tsx` `insert` drops any message whose `seq` the panel already shows. After a restart, new messages reuse old numbers, so the panel drops them.
- A new message with a lower `seq` than the shown ones, and no clash, sorts above the old rows. The old rows no longer exist on the server.
- The catch-up of 0000054 lists after the highest shown `seq`. The server answers with the new messages, and `insert` drops each clash.
- Tests: `test/chat-panel.test.tsx` drives a fake push, a fake status channel, and a fake `listChat`.
- Constraining ADRs: ADR-0035 (proximity chat), ADR-0054 (chat sweep and cursor), ADR-0070 (panel catch-up).
- Backlog: empty.
- Repo instructions: none.
