# Changelog (0000090-mcp-sticky-id-schema-case, 12 DEC 2026)

**Feature:** MCP sticky id schema case
**Version:** 0.24.45 (agent-mcp 0.16.9)
**PR:** [#92](https://github.com/martinmayer-tech/event-storming/pull/92). The north-star skill sets the link in its post-merge commit.

## What changed

- The MCP sticky id pattern lists both hex cases and carries no regex flag.
- The `id` schema that `tools/list` advertises now accepts the upper-case ids that `list_stickies` returns.
- The agent-mcp contract, the agent guide, and the living docs state the rule. ADR-0106 records it.

## Why

JSON Schema patterns carry no flags. The old pattern relied on the `i` flag, so a host that checks arguments refused upper-case ids.

## Deviations

- None.

## Validation results

- The clean clone passed 1188 tests and skipped 1. Playwright passed 40.
- An Ajv probe checked a listed upper-case id against the advertised schema.

## Skipped phases

None.
