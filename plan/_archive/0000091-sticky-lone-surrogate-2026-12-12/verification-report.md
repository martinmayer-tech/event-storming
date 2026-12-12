---
title: "Verification Report - 0000091-sticky-lone-surrogate"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000091-sticky-lone-surrogate

## Started

- The hunt pass 8 probe `surr.mts` started the sync server on the memory store with a local key set and a Yjs client.

## Run

1. Old code: POST with `a\ud800b` answered 201 with the lone surrogate. `GET` and the Yjs client read `a�b`.
2. New code: the same POST answered 400 `invalid-sticky`, and the client saw no sticky.
3. Route, parser, and import tests passed. An emoji in text and a note still parses.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and route test | verified | Steps 1 and 2. `src/sync-server/test/canvas-api.test.ts:448` and `src/board-model/test/schema.test.ts:335`. |
| REQ-001 AC-2 | Parser test | verified | Step 3. `src/board-model/test/canvas-json.test.ts:484`. |
