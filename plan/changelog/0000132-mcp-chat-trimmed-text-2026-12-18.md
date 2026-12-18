# Changelog (0000132-mcp-chat-trimmed-text, 18 DEC 2026)

**Feature:** MCP chat trimmed text
**Version:** 0.24.84
**PR:** [#133](https://github.com/martinmayer-tech/event-storming/pull/133). The north-star skill sets the link in its post-merge commit.

## What changed

- `send_chat` posts the normalised text that its schema checked (ADR-0147).
- `src/agent-mcp/test/chat-tools.test.ts` covers padded text. The 0000107 CRLF case now expects line feeds in the body.

## Why

The ninth-goal code review found that padded text passed the schema but not the 8,192-byte chat body cap.

## Deviations

- One earlier test assertion changed, as the 0000107 note above states.

## Validation results

- Clean-clone full suite: 1,186 passed, 0 failed.
- On a real sync server, padded text now stores `"a"`.

## Skipped phases

None
