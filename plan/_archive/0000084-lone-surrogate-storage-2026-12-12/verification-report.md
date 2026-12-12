---
title: "Verification Report - 0000084-lone-surrogate-storage"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000084-lone-surrogate-storage

## Started

- The hunt pass 6 probe `pgsurr.mts` started the sync server on the PostgreSQL test database with a local key set.
- It saved progress with `\ud800` in a sticky id, then issued a token named `bot\ud800` and listed the tokens.

## Run

1. Old code: the progress write got 500 `server-error`.
2. Old code: the issue got 201 with `bot\ud800`, and the list then read `bot\ufffd`.
3. New code: the progress write got 400 `invalid-body`.
4. New code: the issue got 400 `invalid-body`, and the list stayed empty.
5. Route and store tests passed on the memory store and on PostgreSQL. An emoji record and an emoji name still save.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | PostgreSQL probe and route test | verified | Steps 1, 3, and 5. `src/sync-server/test/tutorial-progress-api.test.ts:151`. |
| REQ-001 AC-2 | PostgreSQL probe and store test on both stores | verified | Steps 2, 4, and 5. `src/sync-server/test/agent-tokens.test.ts:203`. |
