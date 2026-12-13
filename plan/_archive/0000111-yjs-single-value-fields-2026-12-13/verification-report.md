---
title: "Verification Report - 0000111-yjs-single-value-fields"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000111-yjs-single-value-fields

## Started

- The hunt pass 13 probe `ycheck.mts` loaded a canvas into the sync server update check and forged updates from a writer in step with it.

## Run

1. Before the fix, a `ContentAny` and a `ContentString` text item of 100 KB passed, and the stored state grew past 100 KB.
2. After the fix, both got `field text holds more than one value`. The hidden phase got `canvas key phase holds more than one value`.
3. The same text update through `beforeSync` got `invalid-update`.
4. A one-value control update still passed.
5. The schema and update-check tests failed on the old code and pass on the fixed code.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Update-check probe, schema tests, and update-check test | verified | Steps 1 to 5. `src/board-model/test/schema.test.ts:362`, `src/sync-server/test/update-check.test.ts:419`. |
