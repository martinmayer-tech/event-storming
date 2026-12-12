---
title: "Verification Report - 0000082-chat-body-cap"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000082-chat-body-cap

## Started

- The hunt pass 5 probe `chatcap.mts` started the sync server on the memory store with a local key set.
- A second probe, `chatover.mts`, posted padded bodies on either side of the new cap.

## Run

1. Old code: 500 emoji escaped as `\uXXXX` took 6023 bytes, and the server answered `400 body-too-large`.
2. New code: the same body got 201, and the server stored the message.
3. New code: the raw UTF-8 body of 2023 bytes still got 201.
4. New code: an 8183-byte body with an extra key got `400 invalid-body`, so the server read it in full.
5. New code: an 8333-byte body got `400 body-too-large`.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and route test | verified | Steps 1 to 3. `src/sync-server/test/chat-api.test.ts:238`. |
| REQ-001 AC-2 | Real-server probe and route test | verified | Steps 4 and 5. `src/sync-server/test/chat-api.test.ts:253`. |
