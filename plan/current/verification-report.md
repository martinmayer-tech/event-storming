---
title: "Verification Report - 0000083-email-lowercase-length"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000083-email-lowercase-length

## Started

- The hunt pass 6 probe `pgemail.mts` started the sync server on the PostgreSQL test database with a local key set.
- It invited a 253-character email that lower-cases to 263 characters, then signed in a person with that verified email.

## Run

1. Old code: the invite got 500, and PostgreSQL logged 23514. `resolveRole` threw 23514 for the sign-in.
2. New code: the invite got 400 `invalid-email`.
3. New code: the sign-in claimed the canvas as owner, and the server logged no error.
4. Route and store tests passed on the memory store and on PostgreSQL.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | PostgreSQL probe and route test | verified | Steps 1 and 2. `src/sync-server/test/api.test.ts:425`. |
| REQ-001 AC-2 | PostgreSQL probe and store test on both stores | verified | Steps 1, 3, and 4. `src/sync-server/test/access.test.ts:178`. |
