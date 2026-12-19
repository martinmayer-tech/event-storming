# Changelog (0000140-mcp-token-endpoint-check, 19 Dec 2026)

**Feature:** MCP token endpoint check
**Version:** 0.24.92
**PR:** [#143](https://github.com/martinmayer-tech/event-storming/pull/143). The north-star skill sets the link in its post-merge commit.

## What changed

- The MCP server sends its refresh token to an `https` or loopback endpoint only (ADR-0156).
- Discovery and renewal follow no redirect.
- `token-renewal-failed` carries `problem: insecure-endpoint` when the endpoint fails the rule.

## Why

A wrong discovery document or a redirect could have sent the refresh token over the network in clear text.

## Deviations

None.

## Validation results

- Clean-clone full suite: 1,320 passed, 0 new failures, 1 inherited.
- a redirect from a real local provider carried the refresh token nowhere, and plain `http` endpoints got no request.

## Skipped phases

None
