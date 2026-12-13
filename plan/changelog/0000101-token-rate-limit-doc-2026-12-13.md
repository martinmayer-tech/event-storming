# Changelog (0000101-token-rate-limit-doc, 13 DEC 2026)

**Feature:** Token rate limit doc
**Version:** 0.24.56 (e2e 0.24.4)
**PR:** [#103](https://github.com/martinmayer-tech/event-storming/pull/103). The north-star skill sets the link in its post-merge commit.

## What changed

- The agent guide and the README state that chat allows 10 messages per 10 s per token, and that no other route limits a token.
- A repo guard checks both docs against `src/sync-server/src/chat.ts`. ADR-0117 records the rule.

## Why

Both docs said the server sets no rate limit per token. Chat limits each agent token, and the guide already listed its 429.

## Deviations

- None.

## Validation results

- The clean clone passed 1202 tests and skipped 1. Playwright passed 40.
- A probe got 429 on the 11th chat message from one agent token.

## Skipped phases

None.
