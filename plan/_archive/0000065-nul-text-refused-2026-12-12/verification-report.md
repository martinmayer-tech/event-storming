---
title: "Verification Report - 0000065-nul-text-refused"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000065-nul-text-refused

## Started

- A scratch `tsx` probe started a real sync server on the local PostgreSQL 16 test database. It signed tokens with the local test keys and called the routes over HTTP.
- The same probe ran against the `origin/main` copies of `history.ts` and `tutorialProgress.ts`.
- The probe lived in the scratchpad and touched no repo file.

## Run

1. New code: a sticky post with text "a", U+0000, "b" answered 201, and its delete answered 204.
2. New code: `GET /history` answered 200 with an add and a delete entry. Each excerpt read "a", U+FFFD, "b". The log held no `history-write-failed` line.
3. New code: a progress put with U+0000 in the phase answered 400 `invalid-body`. A body nested 100,000 levels deep also answered 400 `invalid-body`.
4. New code: a progress put with a backslash and the letters u0000 answered 204, and a GET returned it unchanged.
5. Old code: the same sticky answered 201 and 204, but `GET /history` returned no entries. The log held 2 `history-write-failed` lines.
6. Old code: the NUL put and the deep put each answered 500 `server-error`.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Unit test and HTTP probe | verified | Step 2. `src/sync-server/test/history.test.ts:150`. |
| REQ-001 AC-2 | PostgreSQL store test and HTTP probe | verified | Steps 2 and 5. `src/sync-server/test/history-store.test.ts:192`. |
| REQ-002 AC-1 | Route test and HTTP probe | verified | Steps 3, 4, and 6. `src/sync-server/test/tutorial-progress-api.test.ts:127`. |
