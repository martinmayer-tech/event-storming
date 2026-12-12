# Changelog (0000083-email-lowercase-length, 12 DEC 2026)

**Feature:** Email lowercase length
**Version:** 0.24.38 (sync-server 0.18.13)
**PR:** [#85](https://github.com/martinmayer-tech/event-storming/pull/85). The north-star skill sets the link in its post-merge commit.

## What changed

- The invite route and `verifiedEmail` lower-case an email first, then check its 254-character limit.
- An invite email over the limit gets 400 `invalid-email`. A verified email over the limit counts as none.
- The OpenAPI spec, the interface contract, and the agent API guide state the rule.
- ADR-0099 records the decision.

## Why

U+0130 lower-cases to 2 characters. A 253-character email became 263, and PostgreSQL refused the row. The invite got 500, and a member with such an email could not open any canvas.

## Deviations

- None.

## Validation results

- The clean clone passed 1173 tests and skipped 1. Playwright passed 40.
- A PostgreSQL probe compared the old and new code on a 253-character email.

## Skipped phases

None.
