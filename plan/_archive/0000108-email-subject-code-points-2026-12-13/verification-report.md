---
title: "Verification Report - 0000108-email-subject-code-points"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000108-email-subject-code-points

## Started

- The hunt pass 11 probe `emailunit.mts` started the sync server on the memory store and signed owner tokens.

## Run

1. Before the fix, an email of 135 code points got 400 `invalid-email`. A member path of 200 code points got 400 `invalid-subject`.
2. After the fix, the invite got 200 and the member path got 404 `member-not-found`.
3. A token with a subject of 200 code points got past the token check.
4. The route, token, and browser tests failed on the old code and pass on the fixed code.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and route test | verified | Steps 1, 2, and 4. `src/sync-server/test/api.test.ts:440`. |
| REQ-001 AC-2 | Real-server probe, token test, and browser module test | verified | Steps 3 and 4. `src/sync-server/test/auth.test.ts:129`, `src/canvas-web/test/local-store.test.ts:148`. |
