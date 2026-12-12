---
title: "Verification Report - 0000088-export-case-variant-ids"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000088-export-case-variant-ids

## Started

- The hunt pass 7 probe `caseexport.mts` started the sync server on the memory store with a local key set.
- A raw Hocuspocus provider stored one sticky id in upper case and in lower case.

## Run

1. Old code: export answered 200 with both ids. Import of that file answered 400 `invalid-canvas-file`.
2. New code: export answered 200 with the upper-case id only. Import answered 200 with 1 added and 0 skipped.
3. board-model tests passed for the pair and for distinct ids.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and round-trip test | verified | Steps 1 and 2. `src/board-model/test/canvas-json.test.ts:460`. |
| REQ-001 AC-2 | Export test | verified | Step 3. `src/board-model/test/canvas-json.test.ts:474`. |
