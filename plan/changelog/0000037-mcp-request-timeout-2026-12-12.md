# Changelog (0000037-mcp-request-timeout, 12 DEC 2026)

**Feature:** End MCP API calls after 30 s
**Version:** 0.24.0 (agent-mcp 0.16.2)
**PR:** [#39](https://github.com/martinmayer-tech/event-storming/pull/39). The north-star skill sets the link in its post-merge commit.

## What changed

- Each `agent-mcp` REST call now ends after 30 s with the tool error `0 timeout`. The limit covers the answer and its body.
- A refused connection still returns `0 unreachable`.
- The tool-error log records the code `timeout`, with no token or cause.
- ADR-0051 records the decision.

## Why

A sync server that accepted a request and never answered left the MCP tool call waiting forever. The agent could not recover or tell the person what went wrong.

## Deviations

- None.

## Validation results

- The clean clone passed 1031 tests and skipped 1. Playwright passed 40.
- The real bin against a stalling server returned `0 timeout` after 30,013 ms.

## Skipped phases

None.
