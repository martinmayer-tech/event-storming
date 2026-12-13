---
title: "Verification Report - 0000114-agent-name-email-refused"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000114-agent-name-email-refused

## Started

- The hunt pass 15 probe `agent-email-name.mts` started the sync server on the memory store on a free port.

## Run

1. Before the fix, issue answered 201 for the name `alice@example.com`. Presence and chat showed that name.
2. After the fix, issue answered 400 and stored no token. Presence and chat with the refused token answered 401 `invalid-token`.
3. The store and resolver tests failed on the old code and pass on the fixed code.
4. The resolver test gave a stored name that holds `@` and got "Agent " plus the first 8 characters of the token id.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and tests | verified | Steps 1 to 3. `src/sync-server/test/agent-tokens.test.ts:346`, `src/sync-server/test/agent-api.test.ts:280`. |
| REQ-001 AC-2 | Resolver test with a stored name | verified | Steps 3 and 4. `src/sync-server/test/agent-tokens.test.ts:353`. |
