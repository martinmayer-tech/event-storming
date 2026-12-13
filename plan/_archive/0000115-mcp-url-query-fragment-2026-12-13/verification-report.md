---
title: "Verification Report - 0000115-mcp-url-query-fragment"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000115-mcp-url-query-fragment

## Started

- The hunt pass 15 probe `mcp-url-fragment.sh` started `event-storming-mcp` with a fragment in `EVENT_STORMING_URL`.
- The probe `mcp-url-query.mts` started the sync server on the memory store on a free port and parsed a base URL with a query.

## Run

1. Before the fix, the fragment start printed a `ws` stack trace. The query config passed, and every call got `invalid-response`.
2. After the fix, the fragment start printed the one line `EVENT_STORMING_URL is invalid` and exited with code 1.
3. After the fix, `parseConfig` refused the query URL with a `ConfigError`.
4. The config tests failed on the old code and pass on the fixed code.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Process start probe and config tests | verified | Steps 1 to 4. `src/agent-mcp/test/config.test.ts:109`. |
