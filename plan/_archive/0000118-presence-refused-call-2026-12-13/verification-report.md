---
title: "Verification Report - 0000118-presence-refused-call"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000118-presence-refused-call

## Started

- The hunt pass 16 probe `presence403.mts` started the sync server on the memory store on a free port.

## Run

1. Before the fix, a viewer agent got 403 `forbidden` on `GET /tutorial-progress`, and presence then listed the agent.
2. After the fix, the same call got 403 `forbidden`, and presence listed the owner only.
3. The API test failed on the old code and passes on the fixed code. It also checks the `read-only` refusal.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and API test | verified | Steps 1 to 3. `src/sync-server/test/presence-history-api.test.ts:131`. |
