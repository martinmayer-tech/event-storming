# Verification Report - 0000133-rest-access-recheck

## Started

- A server from `createSyncServer` on the memory store, run with `tsx` on `main` and on the branch.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: Member removed or demoted | Vitest cases over HTTP with a held body | verified | `src/sync-server/test/access-recheck.test.ts`: 403 `forbidden`, 403 `read-only`, and no sticky. Both cases got 201 before the fix |
| AC-2: Agent token revoked | CLI: a probe holds a sticky body, revokes the token, and ends the body | verified | The branch answered 401 and held 0 stickies. `main` answered 201 and held 1 |
| AC-3: Chat and progress | Vitest cases over HTTP with a held body | verified | Both writes got 403 `forbidden`. Chat got 201 before the fix |
