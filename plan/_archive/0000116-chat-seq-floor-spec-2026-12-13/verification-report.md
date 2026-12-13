---
title: "Verification Report - 0000116-chat-seq-floor-spec"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000116-chat-seq-floor-spec

## Started

- The hunt pass 15 probe `chatfloor.mts` drove the chat store with a fake clock.

## Run

1. The probe sent 5 messages on `canvas-a` and moved the clock past 24 h and one sweep.
2. `canvas-b`, never used, listed cursor 5. Its first message got `seq` 6.
3. The spec descriptions of `seq` and `cursor` state the floor and cite ADR-0054.
4. The guard test failed on the old spec and passes on the fixed spec.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Store probe and guard test | verified | Steps 1 to 4. `src/sync-server/test/chat-store.test.ts:189`. |
