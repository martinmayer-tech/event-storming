---
title: "Discovery - 0000054-panel-catch-up-after-reconnect"
summary: "Raw findings before the self-check for the Chat and History catch-up fix."
---
# Discovery - 0000054-panel-catch-up-after-reconnect

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000053 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `3a054e5` after PR #55 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.8`. `canvas-web` is at `0.24.8`.
- `ChatPanel.tsx:77` lists chat once when the panel opens. After that it reads only the chat push.
- `HistoryPanel.tsx:90` lists the first history page once when the panel opens. After that it reads only the history push.
- The server sends pushes over the canvas link. It never replays a push that a closed link missed.
- A link closes at each token expiry, about every 5 minutes, and on each network drop. An open panel then misses what others did in the gap.
- `listChat` takes `after`, the highest `seq` the reader holds. `insert` in `ChatPanel.tsx:30` skips a known `seq`.
- `listHistory` returns the newest page first. `upsert` and `appendPage` in `HistoryPanel.tsx` skip a known `id`.
- `session.onStatus` reports each change of the link status, as 0000053 uses for voice.
- Tests: `test/chat-panel.test.tsx` and `test/history-panel.test.tsx` drive fake APIs.
- Constraining ADRs: ADR-0035 (chat), ADR-0023 (presence and history), ADR-0060 (History load older).
- Backlog: empty.
- Repo instructions: none.
