# Changelog (0000117-mcp-feed-forbidden-ends-access, 13 DEC 2026)

**Feature:** MCP feed forbidden ends access
**Version:** 0.24.72 (agent-mcp 0.16.15)
**PR:** [#119](https://github.com/martinmayer-tech/event-storming/pull/119). The north-star skill sets the link in its post-merge commit.

## What changed

- A refused change feed upgrade with 403 `forbidden` ends access at once. `get_changes` then returns `401 access-lost`. ADR-0133 records the choice.
- The MCP guide, the agent-mcp contract, and the living docs state the rule.

## Why

After the owner removed a member, the feed renewed its token and got 403 on each reconnect. It retried with no end, and `get_changes` hid the loss behind empty pages.

## Deviations

- The docs edit pass ran inline after a worker restart, not in a subagent.

## Validation results

- The clean clone passed 1236 tests and skipped 1. Playwright passed 40.
- A real-server probe showed `401 access-lost` after the member removal.

## Skipped phases

None.
