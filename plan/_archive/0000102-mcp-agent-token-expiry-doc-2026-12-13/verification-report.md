---
title: "Verification Report - 0000102-mcp-agent-token-expiry-doc"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000102-mcp-agent-token-expiry-doc

## Started

- The hunt pass 10 probe `agentexpiry.mts` started the sync server on the memory store with a movable clock and made a default agent token.

## Run

1. The token's `expiresAt` fell 90 days after `createdAt`. A call answered 200 at once and 401 `invalid-token` with the clock 91 days on.
2. Old guide: the guard failed. New guide: the guard passed.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and repo guard | verified | Steps 1 and 2. `src/e2e/repo/agent-doc-limits.test.ts:37`. |
