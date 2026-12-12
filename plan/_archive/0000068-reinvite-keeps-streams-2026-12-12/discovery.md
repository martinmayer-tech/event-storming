---
title: "Discovery - 0000068-reinvite-keeps-streams"
summary: "Raw findings before the self-check for the re-invite fix."
---
# Discovery - 0000068-reinvite-keeps-streams

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000067 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #69 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.22`. sync-server `0.18.6`.
- A scratch probe ran a real sync server on the memory store:
  - The owner invited an editor, who accepted. An MCP change feed opened with the editor's token.
  - The owner sent the same invite with the same role again. The route answered 200.
  - The server closed the stream with 4401, and the feed answered `401 access-lost` from then on.
  - `GET /stickies` with the same token still answered 200.
- `putInvite` in both stores (`access.ts:139` and `:315`) returns `role-changed` for any member match. It never compares the old role.
- The invite route (`api.ts:435`) calls `closeConnections` on each `role-changed`.
- `closeConnections` (`index.ts:331`) closes Yjs connections and tells each listener. The event stream listener (`events.ts:305`) closes each stream with 4401 `access-changed`.
- `openapi.yaml` says the stream closes with 4401 when the caller loses the member role or the token goes. It does not list a role change.
- Both roles can read the stream, so a role change leaves stream access as it was.
- The change feed treats any 4401 as lost access (`agent-mcp/src/changeFeed.ts:258`, ADR-0034).
- Tests: `sync-server/test/access.test.ts`, `api.test.ts`, `events.test.ts`.
- Constraining ADRs: ADR-0014 (access changes), ADR-0021 (event stream), ADR-0034.
- Backlog: empty.
- Repo instructions: none.
