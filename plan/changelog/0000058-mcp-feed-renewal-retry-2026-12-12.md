# Changelog (0000058-mcp-feed-renewal-retry, 12 DEC 2026)

**Feature:** MCP feed renewal retry
**Version:** 0.24.13 (agent-mcp 0.16.3)
**PR:** [#60](https://github.com/martinmayer-tech/event-storming/pull/60). The north-star skill sets the link in its post-merge commit.

## What changed

- `TokenSource` gains `renewResult()`, which reads `renewed`, `refused`, or `unreachable`.
- A 400 or 401 answer reads `refused`. Any other failure reads `unreachable`.
- The `token-renewal-failed` log line gains `refused`.
- The change feed keeps its connection on an `unreachable` renewal and reconnects on its backoff.
- A `refused` renewal still ends access at once.
- ADR-0074 records the decision.

## Why

A renewal that could not reach the identity provider ended the agent's change feed for good. The refresh token still lived, so a short provider outage cost the agent its feed.

## Deviations

- The execution plan now lists `docs/agent-mcp.md`, which `docs-check ship` required.

## Validation results

- The clean clone passed 1096 tests and skipped 1. Playwright passed 40.
- Against the local Keycloak, a bogus refresh token read `refused` and a closed-port issuer read `unreachable`. A real refresh token read `renewed`.

## Skipped phases

None.
