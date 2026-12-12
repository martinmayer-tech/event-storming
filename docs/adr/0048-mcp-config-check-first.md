---
title: "ADR 0048: MCP config check before server modules"
summary: "The MCP main module checks its config before it loads the server modules, and the start test runs warm."
status: "accepted"
component: "agent-mcp"
version: "0.16.1"
---
# ADR-0048 - MCP config check before server modules

**Feature:** 0000034-mcp-start-timing-flake
**Decided by:** agent
**Date:** 2026-12-12T02:50:13Z

## Context

The agent-mcp start test expects a config error to exit within 2 s. It took 2,023 ms once in CI on PR #31. `src/main.ts` imports the MCP SDK, the API client, and the server as static imports. Node loads and transforms all of them before the config check runs. The test also starts the clock on a cold `tsx` cache.

## Decision

- `src/main.ts` imports only `./config` up front. It loads the other modules with dynamic imports once the config check passes.
- The config-error test block runs one untimed start first, so the timed starts measure a warm start.
- The 2 s limit stays.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Raise the limit to 3 s | One-line change | Weakens the req-001 criterion of 0000008 | The pipeline never weakens a test |
| Build agent-mcp with `tsc` and time the built bin | Removes `tsx` from the timed path | `board-model` exports TypeScript source | ADR-0022 rules out a plain build |
| Warm start alone | Test-only change | Users still pay for the server modules on a config error | The order change also helps users |

## Consequences

**Positive:**
- A config error exits before the SDK and server modules load, so it fails faster for users and in CI.

**Negative:**
- `main.ts` reads less plainly with dynamic imports.

## Related ADRs

- ADR-0022 - related-to
- ADR-0047 - related-to
