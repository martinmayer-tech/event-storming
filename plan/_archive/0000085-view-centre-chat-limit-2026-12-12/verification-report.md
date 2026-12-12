---
title: "Verification Report - 0000085-view-centre-chat-limit"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000085-view-centre-chat-limit

## Started

- The probe `farcentre2.mts` started the sync server on the memory store with a local key set.
- It drove the real `viewport.ts` functions: zoom fully out, then centre on a sticky at x = 1e12.

## Run

1. Old code (hunt pass 6, `farcentre.mts`): the centre read x = 10000006400. The chat send got 400 `invalid-body`, and the list got 400 `invalid-query`.
2. New code: `viewCentre` read x = 1e10, and `isChatPoint` held.
3. New code: the chat send from that point got 201, and the list near it got 200 with the message.
4. Unit tests passed at both offset limits and at a near view.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and unit test | verified | Steps 1 to 3. `src/canvas-web/test/viewport.test.ts:155`. |
| REQ-001 AC-2 | Unit test | verified | Step 4. `src/canvas-web/test/viewport.test.ts:166`. |
