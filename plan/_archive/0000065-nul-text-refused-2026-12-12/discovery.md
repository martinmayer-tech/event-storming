---
title: "Discovery - 0000065-nul-text-refused"
summary: "Raw findings before the self-check for the NUL text fix."
---
# Discovery - 0000065-nul-text-refused

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000064 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #66 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.19`. sync-server `0.18.5`.
- A scratch probe against the local PostgreSQL 16 ran two queries:
  - `select $1::text` with `"a\u0000b"` failed with code `22021`.
  - `select $1::jsonb` with a JSON value that holds U+0000 failed with code `22P05`.
- The sticky text check (`board-model/src/schema.ts:38`) bounds the length only. A U+0000 passes every write path.
- `excerptOf` (`sync-server/src/history.ts:78`) keeps the first 80 code points as they are. It is the only excerpt source.
- `record` in `history.ts` catches the store error and logs `history-write-failed`. The add, each update, and the delete of such a sticky never reach history.
- The tutorial progress claim from the hunt does not hold for the real client:
  - `snapshotCanvas` (`canvas-web/src/tutorial.ts:74`) stores no sticky text. The note is a boolean.
  - A hand-written `PUT /tutorial-progress` body with U+0000 in a string still passes `isProgressRecord`. The `$3::jsonb` insert then fails, and the route answers 500.
- Chat (`board-model/src/chat.ts:21`), agent names, and invite emails already refuse control characters.
- Tests: `sync-server/test/history.test.ts`, `sync-server/test/tutorial-progress-api.test.ts`, `sync-server/test/tutorial-progress-store.test.ts`.
- Constraining ADRs: ADR-0044, ADR-0045 (tutorial progress), and the history ADRs.
- Backlog: empty.
- Repo instructions: none.
