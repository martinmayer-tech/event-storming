# Changelog (0000102-mcp-agent-token-expiry-doc, 13 DEC 2026)

**Feature:** MCP agent token expiry doc
**Version:** 0.24.57 (e2e 0.24.5)
**PR:** [#104](https://github.com/martinmayer-tech/event-storming/pull/104). The north-star skill sets the link in its post-merge commit.

## What changed

- The MCP guide states that an agent token lasts 90 days by default, 365 at most, and that the owner then issues another.
- The agent doc guard checks the guide against `src/sync-server/src/agentTokens.ts`. ADR-0118 records the rule.

## Why

The MCP guide said an agent token never expires. The server refuses a token after its expiry (ADR-0019).

## Deviations

- The design first cited ADR-0086 for token expiry. ADR-0019 is the right ADR, and the design now cites it.

## Validation results

- The clean clone passed 1203 tests and skipped 1. Playwright passed 40.
- A probe showed a default token refused 91 days after issue.

## Skipped phases

None.
