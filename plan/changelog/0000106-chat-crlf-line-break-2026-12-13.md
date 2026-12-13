# Changelog (0000106-chat-crlf-line-break, 13 DEC 2026)

**Feature:** Chat CRLF line break
**Version:** 0.24.61 (board-model 0.16.7)
**PR:** [#108](https://github.com/martinmayer-tech/event-storming/pull/108). The north-star skill sets the link in its post-merge commit.

## What changed

- `normaliseChatText` turns each CRLF pair and lone CR into a line feed before it trims and checks the text. ADR-0122 records the rule.
- The board-model and agent-mcp contracts, the OpenAPI chat schema, and the agent API guide state the rule.

## Why

The chat route refused a CRLF line break with 400, though the docs allow a line break. Windows tools and many HTTP clients send CRLF.

## Deviations

None.

## Validation results

- The clean clone passed 1210 tests and skipped 1. Playwright passed 40.
- A route probe showed a CRLF post stored with LF and NEL refused.

## Skipped phases

None.
