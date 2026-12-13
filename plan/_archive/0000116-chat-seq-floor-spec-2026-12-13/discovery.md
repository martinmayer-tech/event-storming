---
title: "Discovery - 0000116-chat-seq-floor-spec"
summary: "Raw findings before the self-check for the chat sequence floor in the OpenAPI spec."
---
# Discovery - 0000116-chat-seq-floor-spec

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000115 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #117 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.70`. sync-server `0.18.26`.
- `src/sync-server/docs/openapi.yaml:1435` states that `ChatMessage.seq` starts from 1.
- `src/sync-server/docs/openapi.yaml:1546` states that `ChatPage.cursor` is 0 with no message.
- ADR-0054 sets a sequence floor. A canvas with no entry answers the floor as its cursor, and its first message gets a `seq` above the floor.
- `src/sync-server/docs/interface-contract.md` and `docs/agent-api.md:280` already state the floor.
- A probe (hunt pass 15, `chatfloor.mts`) saw cursor 5 and first `seq` 6 on an unused canvas after a sweep.
- The code follows ADR-0054. Only the spec text is stale.
- Backlog: empty.
- Repo instructions: none.
