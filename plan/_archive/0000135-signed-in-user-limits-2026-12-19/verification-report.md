# Verification Report - 0000135-signed-in-user-limits

## Started

- sync-server: started on `main` and on the branch, with REST calls from one person.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: Sticky cap | Vitest and a running server | verified | `canvas-cap.test.ts`, `user-limits.test.ts`, and `canvas-full.test.tsx`. `main` took an import past 20,000 stickies, and the branch answered 409. |
| AC-2: Owner cap | Vitest | verified | `user-limits.test.ts`, on the memory store and on PostgreSQL, also with claims that run together |
| AC-3: Call limit | Vitest and a running server | verified | `user-limits.test.ts`. Of 400 calls in a row, `main` answered all and the branch answered 103 with 429. |
