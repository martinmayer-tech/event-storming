# Changelog (0000034-mcp-start-timing-flake, 12 DEC 2026)

**Feature:** MCP start test timing
**Version:** 0.24.0 (agent-mcp 0.16.1)
**PR:** [#36](https://github.com/martinmayer-tech/event-storming/pull/36). The north-star skill sets the link in its post-merge commit.

## What changed

- `src/agent-mcp/src/main.ts` checks the config before it loads the MCP SDK and the server modules.
- A config error now exits in about 150 ms on the build host, against 360 to 390 ms before.
- The config-error test block runs one untimed start first. The 2 s limit stays.
- A module probe test proves a config error loads no SDK or server module.
- ADR-0048 records the decision. ADR-0047 records the sixth goal order.

## Why

The start-time test took 2,023 ms against its 2 s limit once in CI. The sixth goal asks for continual improvement, and a flaky check slows every later PR.

## Deviations

- The agent-mcp version is 0.16.1, read from `component.yml`. The design first named 0.10.1 from `package.json`.
- The agent-mcp test coverage table was stale. It now lists 100 tests in 13 files.

## Validation results

- The clean clone passed 1012 tests and skipped 1.
- A run of the bin with a module probe showed 0 SDK modules on a config error.
- A valid start listed 14 tools.

## Skipped phases

None.
