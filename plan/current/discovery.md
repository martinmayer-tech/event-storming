---
title: "Discovery - 0000072-history-delete-merge"
summary: "Raw findings before the self-check for the history merge fix."
---
# Discovery - 0000072-history-delete-merge

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000071 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #73 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.26`. sync-server `0.18.10`.
- A scratch probe ran a real sync server on the memory store:
  - An agent imported sticky A. The owner deleted A over REST 5.5 s later.
  - The agent imported A again. The owner then changed A's text within 5 s of the delete.
  - `GET /history` showed `delete "edited by owner"` by the owner, and no update entry. The delete entry's time moved past the re-import entry.
- `record` (`history.ts:368`) merges an update into `latest`, the actor's last entry for that sticky, within the 5 s window. It never checks that entry's action.
- A delete also sets `latest` (`history.ts:378`).
- `LatestEntry` (`history.ts:295`) holds the id and time only.
- Tests: `sync-server/test/history.test.ts` covers merges, including "never merges a delete".
- Constraining ADRs: ADR-0028 (history), ADR-0052.
- Backlog: empty.
- Repo instructions: none.
