# Changelog (0000057-silent-renewal-retry, 12 DEC 2026)

**Feature:** Silent renewal retry
**Version:** 0.24.12 (canvas-web 0.24.12)
**PR:** [#59](https://github.com/martinmayer-tech/event-storming/pull/59). The north-star skill sets the link in its post-merge commit.

## What changed

- `RenewalError` gains `ended`. `auth.ts` sets it when the provider answers `invalid_grant`, `login_required`, `interaction_required`, or `consent_required`.
- The session stops with the reload prompt only for an ended renewal.
- Any other failed renewal keeps the canvas, and the status reads "Offline".
- While online, the session retries after 1 s and doubles the wait up to 30 s. A success resets the wait.
- ADR-0073 records the decision.

## Why

A failed renewal while online ended the canvas, even when the identity provider had only blinked. The sign-in session at the provider still lived.

## Deviations

- None.

## Validation results

- The clean clone passed 1089 tests and skipped 1. Playwright passed 40.
- A browser check blocked the token endpoint during a renewal. The old code showed "Your sign-in has expired." The new code read "Offline", then "Connected" 2,319 ms after the endpoint returned.

## Skipped phases

None.
