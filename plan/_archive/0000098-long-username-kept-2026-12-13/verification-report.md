---
title: "Verification Report - 0000098-long-username-kept"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000098-long-username-kept

## Started

- The hunt pass 9 probe `longname.mts` started the sync server on the memory store with a local key set. It called `GET /presence` with signed tokens.

## Run

1. Old code: 256 letters and 128 emoji each read "Person owner-su". 255 letters read a 64-letter name.
2. New code: all four names read their first 64 code points, with status 200.
3. The verifier test keeps both long claims whole and checks the person name.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and unit test | verified | Steps 1 to 3. `src/sync-server/test/auth.test.ts:117`. |
