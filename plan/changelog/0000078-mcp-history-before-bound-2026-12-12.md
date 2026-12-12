# Changelog (0000078-mcp-history-before-bound, 12 DEC 2026)

**Feature:** MCP history before bound
**Version:** 0.24.33 (agent-mcp 0.16.7)
**PR:** [#80](https://github.com/martinmayer-tech/event-storming/pull/80). The north-star skill sets the link in its post-merge commit.

## What changed

- The MCP tool `get_history` refuses a `before` above 9223372036854775807 with an input error and no request.
- The OpenAPI text and both agent guides state the bound.
- ADR-0094 records the decision.

## Why

The server refuses a `before` above the PostgreSQL bigint maximum. The tool sent such a value, so the agent got a server error for its own input.

## Deviations

- None.

## Validation results

- The clean clone passed 1161 tests and skipped 1. Playwright passed 40.
- A real-server probe compared the old and new tool on values at and above the bound.

## Skipped phases

None.
