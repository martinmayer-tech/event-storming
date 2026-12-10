---
title: "Discovery - 0000018-bounded-history-writes"
summary: "Raw findings for the history write queue that has no bound."
---
# Discovery - 0000018-bounded-history-writes

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/0000015-same-runner-frame-time-gate-2026-12-10/` exists |
| Git pre-flight | `ccr-faa7b161-q4ts8j`, reset to `origin/main` (`b6044e3`) after PR #15 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.11.0`
- Repo instructions (`ravintio-overrides/instructions/`): None
- Constraining ADRs: 0023 (presence and history).
- Backlog 0000018 is this row. Backlog 0000019 serves a later row, so it stays.
- `src/sync-server/src/history.ts` chains one write per sticky change on a per-canvas promise queue. The queue has no length limit.
- A drag emits one transaction per frame. Each update within 5 s merges into the actor's latest entry, at one database update per frame.
- `createPostgresHistoryStore.append` runs the cap delete on every insert, over the `(canvas_id, entry_id desc)` index.
- ADR-0023 says "Each insert deletes the canvas's rows older than the newest 10,000".
- `docs/agent-api.md:235` promises at most 10,000 entries per canvas. That promise must hold.
- `src/sync-server/test/history-store.test.ts:100` checks exactly 10,000 rows after 10,005 inserts.
- Database tests need `TEST_DATABASE_URL`. The clean-clone baseline skips them.

## Light self-check

- Expected behaviour:
  - Queued updates for one actor and sticky coalesce in memory before the write.
  - Each canvas queue holds at most 1,000 writes. Past that, the recorder drops the entry and logs `history-dropped`.
  - The Postgres store runs the cap delete once per 100 inserts per canvas. The table still never holds more than 10,000 rows per canvas.
- Acceptance check: unit tests with a slow store show coalescing, the queue cap, and the log. A database test shows the bound over 10,105 inserts.
- Version bump: minor, to 0.12.0. `sync-server` changes runtime behaviour.
