# Changelog (0000069-owner-email-refresh, 12 DEC 2026)

**Feature:** Owner email refresh
**Version:** 0.24.24 (sync-server 0.18.8)
**PR:** [#71](https://github.com/martinmayer-tech/event-storming/pull/71). The north-star skill sets the link in its post-merge commit.

## What changed

- The invite route answers 409 `is-owner` when the email matches the caller's own verified email, in any letter case.
- Each WebSocket connect writes the member's verified email to their row when it differs.
- An unverified token, or an email over 254 characters, leaves the stored email alone.
- ADR-0085 records the decision.

## Why

An owner who claimed a canvas before verifying their email kept a row with no email. They could invite their own address, and the member list showed no email for them.

## Deviations

- The 254-character guard also lets a first opener with a longer email claim a canvas. The PostgreSQL insert refused such an email before.

## Validation results

- The clean clone passed 1139 tests and skipped 1. Playwright passed 40.
- A WebSocket probe on new and old code checked the self-invite and the email refresh.

## Skipped phases

None.
