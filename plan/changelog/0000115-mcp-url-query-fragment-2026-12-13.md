# Changelog (0000115-mcp-url-query-fragment, 13 DEC 2026)

**Feature:** MCP URL query fragment
**Version:** 0.24.70 (agent-mcp 0.16.14)
**PR:** [#117](https://github.com/martinmayer-tech/event-storming/pull/117). The north-star skill sets the link in its post-merge commit.

## What changed

- The MCP config refuses an `EVENT_STORMING_URL` or `EVENT_STORMING_OIDC_ISSUER` with a `?`, a `#`, or user info. ADR-0131 records the choice.
- The MCP guide, the agent-mcp contract, and the living docs state the rule.

## Why

The client joins API paths to the base URL as a string. A query broke every tool call, user info made `fetch` refuse each request, and a fragment stopped the process with a stack trace.

## Deviations

- The decisions index reached 803 words. Three older index titles are shorter now.

## Validation results

- The clean clone passed 1234 tests and skipped 1. Playwright passed 40.
- A process start probe showed the one-line config error for a fragment.

## Skipped phases

None.
