# Changelog (0000110-mcp-read-chat-pair-check, 13 DEC 2026)

**Feature:** MCP read chat pair check
**Version:** 0.24.65 (agent-mcp 0.16.13)
**PR:** [#112](https://github.com/martinmayer-tech/event-storming/pull/112). The north-star skill sets the link in its post-merge commit.

## What changed

- The MCP `read_chat` input schema needs `x` and `y` together. ADR-0126 records the choice.
- A lone coordinate gets the SDK text `MCP error -32602: Input validation error`, as every other bad input does.
- The agent-mcp contract and the MCP guide state the refusal.

## Why

The tool handler checked the pair and returned a text with no `MCP error -32602:` prefix. The MCP guide and quirk Q-2 state that prefix for every bad input.

## Deviations

None.

## Validation results

- The clean clone passed 1219 tests and skipped 1. Playwright passed 40.
- A real-server MCP probe showed the SDK text for a lone coordinate, and a full pair still reads chat.

## Skipped phases

None.
