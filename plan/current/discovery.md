---
title: "Discovery - 0000080-chat-restart-catch-up"
summary: "Raw findings before the self-check for the Chat catch-up after a server restart."
---
# Discovery - 0000080-chat-restart-catch-up

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000079 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #81 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.34`. canvas-web `0.24.27`.
- A jsdom probe (hunt pass 5, `chatreset.mts`) showed "old one" and "old two", seq 1 and 2.
- The server restarted, and the new run took 3 messages, seq 1 to 3. On reconnect, the panel showed "old one", "old two", and "new three".
- Cause: the catch-up (`ChatPanel.tsx:135`) asks for messages after the highest shown `seq`.
- The server (`chat.ts:141`) treats `after` as 0 only when it is above its own `lastSeq`. So it returned only seq 3.
- The reset check of ADR-0076 needs a shared `seq` or a lower `seq` with a later time. Seq 3 shows neither.
- The 0000054 catch-up test (`chat-panel.test.tsx:266`) expects the `after` cursor.
- REST and MCP readers that pass `after` share the blind spot. `docs/agent-api.md:278` states that a restart clears chat.
- Constraining ADRs: ADR-0070 (catch-up), ADR-0076 (reset check).
- Backlog: empty.
- Repo instructions: none.
