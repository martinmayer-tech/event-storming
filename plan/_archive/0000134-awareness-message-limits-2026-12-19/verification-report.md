# Verification Report - 0000134-awareness-message-limits

## Started

- sync-server: started on `main` and on the branch with two `@hocuspocus/provider` clients.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: Small state | Vitest and a running server | verified | `awareness-limits.test.ts`. A 200,000-character field reached the peer on `main` and did not on the branch. |
| AC-2: Own client id | Vitest | verified | `awareness-limits.test.ts`, cases for forged ids, removals, and reconnects |
| AC-3: Rate limit | Vitest | verified | `awareness-limits.test.ts`, a flood of 200 updates and a unit case with a set clock |
