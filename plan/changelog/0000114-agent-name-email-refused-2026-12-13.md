# Changelog (0000114-agent-name-email-refused, 13 DEC 2026)

**Feature:** Agent name email refused
**Version:** 0.24.69 (sync-server 0.18.26)
**PR:** [#116](https://github.com/martinmayer-tech/event-storming/pull/116). The north-star skill sets the link in its post-merge commit.

## What changed

- Token issue refuses an agent name that holds `@` with 400 `invalid-body`. ADR-0130 records the choice.
- The caller resolver shows "Agent " plus the first 8 characters of the token id for a stored name that holds `@`.
- The sync-server contract, the OpenAPI spec, the agent API guide, and the living docs state the rule.

## Why

ADR-0023 states that the server never shows an email address. A token named `alice@example.com` showed that address in presence, chat, and history.

## Deviations

- The component registry row for sync-server dropped the `DATABASE_URL` mention to keep one sentence under 25 words. The dependency graph and the manifest name it.

## Validation results

- The clean clone passed 1229 tests and skipped 1. Playwright passed 40.
- A real-server probe saw issue refuse the name with 400.

## Skipped phases

None.
