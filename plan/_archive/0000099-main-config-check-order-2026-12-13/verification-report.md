---
title: "Verification Report - 0000099-main-config-check-order"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000099-main-config-check-order

## Started

- The hunt pass 9 probe `mainorder.sh` started `src/main.ts` with `tsx`. It set the issuer and origins, a bad `TURN_URLS`, and no `DATABASE_URL`.

## Run

1. Old code: stderr held `turn-config-invalid`, and the process exited 1.
2. New code: stderr held `storage-unavailable` with the missing `DATABASE_URL` reason, and the process exited 1.
3. The TURN test with `SYNC_STORAGE=memory` still reads `turn-config-invalid`.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Process start and integration test | verified | Steps 1 to 3. `src/sync-server/test/main.test.ts:93`. |
