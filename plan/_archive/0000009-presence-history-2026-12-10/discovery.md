---
title: "Discovery - 0000009-presence-history"
summary: "Raw findings before the self-check for the presence list and the edit history."
---
# Discovery - 0000009-presence-history

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000008, 0000014, and 0000016 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `1fc9f0f` after PR #10 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.8.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`.
- The north star asks that agent actions show as agent-authored in the presence list and history. No presence list or history exists yet.
- Constraining ADRs:
  - ADR-0019: agent tokens carry a name, set by the owner.
  - ADR-0021: the event stream names each change's actor as `{kind, id}`.
  - ADR-0022: the MCP server wraps the agent API.
- `actorOf` in `src/sync-server/src/events.ts:181` names the writer of each transaction. A Yjs update carries its connection context. A REST write carries a `RestContext` with its actor.
- `ConnectionContext` (`src/sync-server/src/index.ts:111`) holds kind, subject, token id, role, and expiry. It holds no display name.
- `VerifiedToken` (`src/sync-server/src/auth.ts:12`) carries `preferred_username` and `email`. Agent token records carry the owner-set `name`.
- The event stream observes the sticky map only while a stream is open (`events.ts:312`). Nothing records changes while no stream is open.
- Hocuspocus 4.10 offers `Document.broadcastStateless` and the provider's `onStateless`. A server-authored message can reach every browser of a canvas.
- Browsers send an awareness heartbeat every 4 s (0000006). Awareness state is client-set, so a client could claim any name.
- Storage: migrations 001 to 003 exist. The memory store and the PostgreSQL store both serve tests.
- Backlog: 0000015 stays open. It serves the CI gate.
- Repo instructions: none.
