---
title: "Verification Report - 0000070-blank-agent-name"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000070-blank-agent-name

## Started

- A scratch tsx probe started the sync server on the memory store with local test keys.
- The owner claimed canvas `c1` and posted agent tokens with six names.
- The same probe ran against the `origin/main` copy of `agentTokens.ts`.

## Run

1. New code: names of three spaces, U+200B, U+200B with a space and U+2060, and U+3000 each got 400 `invalid-body`.
2. New code: " Bot " and "Bot" each got 201 with the name as sent.
3. Old code: all six names got 201.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Store test on both stores, and the HTTP probe | verified | Steps 1 and 2. `src/sync-server/test/agent-tokens.test.ts:187` also issues CJK, Arabic, and emoji names. |
| REQ-001 AC-2 | HTTP probe and route test | verified | Steps 1 and 3. `src/sync-server/test/agent-api.test.ts:311`. |
