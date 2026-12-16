# Changelog (0000127-mcp-short-token-renewal, 16 DEC 2026)

**Feature:** MCP short token renewal
**Version:** 0.24.79 (agent-mcp 0.16.16)
**PR:** [#127](https://github.com/martinmayer-tech/event-storming/pull/127). The north-star skill sets the link in its post-merge commit.

## What changed

- The MCP token source renews when the time left is at most the smaller of 60 s and half the token lifetime. ADR-0141 records the choice.

## Why

The eighth-goal code review found that a token of 60 s or less renewed before every call. A probe counted 6 provider requests for 5 calls.

## Deviations

- The suite ran in the working tree. The clean clone had no `node_modules`.

## Validation results

- The full suite passed 1,182 tests with 0 failures. sync-server skipped 71 database tests.
- The review probe now counts 1 provider request for 5 calls.

## Skipped phases

None.
