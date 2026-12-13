---
title: "Verification Report - 0000106-chat-crlf-line-break"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000106-chat-crlf-line-break

## Started

- The hunt pass 10 probe `edges.mts` started the sync server on the memory store and posted chat as the owner.

## Run

1. Before the fix, "line1\r\nline2" got 400 `invalid-body`.
2. After the fix, it got 201 and the stored text read "line1\nline2". NEL inside a text still got 400.
3. The unit tests failed on the old code and pass on the fixed code.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Route probe and unit test | verified | Steps 1 to 3. `src/board-model/test/chat.test.ts:57`. |
| REQ-001 AC-2 | Unit test | verified | Step 3. The test runs the shared function the route calls. |
