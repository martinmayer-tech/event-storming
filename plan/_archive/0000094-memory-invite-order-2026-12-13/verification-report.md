---
title: "Verification Report - 0000094-memory-invite-order"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000094-memory-invite-order

## Started

- The hunt pass 8 probe `inviteorder.mts` reset the test database and ran both access stores.

## Run

1. Old code: after invites to a, b, and a again, memory listed a before b. PostgreSQL listed b before a.
2. New code: both stores listed b, then a with the viewer role.
3. The contract test checks the same order on both stores.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Probe on both stores and contract test | verified | Steps 1 to 3. `src/sync-server/test/access.test.ts:128`. |
