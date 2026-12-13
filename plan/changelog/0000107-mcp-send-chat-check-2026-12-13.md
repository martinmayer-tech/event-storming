# Changelog (0000107-mcp-send-chat-check, 13 DEC 2026)

**Feature:** MCP send chat check
**Version:** 0.24.62 (agent-mcp 0.16.11)
**PR:** [#109](https://github.com/martinmayer-tech/event-storming/pull/109). The north-star skill sets the link in its post-merge commit.

## What changed

- The MCP `send_chat` text schema runs the shared `normaliseChatText` check from board-model. ADR-0123 records the rule.
- The agent-mcp contract and the MCP guide state the rule.

## Why

The schema counted raw code points, so it refused CRLF text the server takes. It also sent whitespace-only text and control characters, which the server refuses.

## Deviations

- The decisions index reached its 800-word limit. The `proposed` status meaning is shorter now.

## Validation results

- The clean clone passed 1214 tests and skipped 1. Playwright passed 40.
- A real-server probe showed MCP and REST accept the same CRLF text, and bad text sends no request.

## Skipped phases

None.
