---
title: "Verification Report - 0000117-mcp-feed-forbidden-ends-access"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000117-mcp-feed-forbidden-ends-access

## Started

- The hunt pass 16 probe `feed403.mts` started the sync server on the memory store and ran the real change feed with a fake identity provider.

## Run

1. Before the fix, the owner removed the member, and the feed retried the 403 refusal with no end. `get_changes` returned empty pages.
2. After the fix, the feed logged one `stream-refused` 403 and then `access-lost` with code 403.
3. Each later `get_changes` returned `401 access-lost`.
4. The feed test failed on the old code and passes on the fixed code.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and feed test | verified | Steps 1 to 4. `src/agent-mcp/test/change-feed.test.ts:330`. |
