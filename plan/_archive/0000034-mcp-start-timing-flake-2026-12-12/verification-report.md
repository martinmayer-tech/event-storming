---
title: "Verification Report - 0000034-mcp-start-timing-flake"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000034-mcp-start-timing-flake

## Started

- The bin `src/agent-mcp/bin/event-storming-mcp.mjs` with `node`, from the working tree at the P2 head. No server ran for the error paths.
- For the valid start, the bin with `EVENT_STORMING_URL=http://127.0.0.1:9`, fed MCP messages on stdin.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | CLI with a module probe | verified | A missing-token start resolved 292 modules. 0 came from `@modelcontextprotocol`, 0 were server modules, and 1 was `src/config.ts`. |
| REQ-001 AC-2 | CLI over stdio | verified | A valid config answered `initialize` as `event-storming` and listed 14 tools. `bin.test.ts` calls a tool against a live sync server and passed in the full suite. |
| REQ-002 AC-1 | CLI timing, and the test run | verified | Three missing-token starts exited with code 1 in 140 to 149 ms. A bad canvas exited with code 1 in 153 ms. Stderr named the variable only. `config.test.ts` passed with the warm start in `beforeAll`. |

## Comparison

- Before the change, a warm missing-token start took 360 to 390 ms on the same host (discovery).
