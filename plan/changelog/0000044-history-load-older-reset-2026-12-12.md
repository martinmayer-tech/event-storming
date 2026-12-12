# Changelog (0000044-history-load-older-reset, 12 DEC 2026)

**Feature:** History load older reset
**Version:** 0.24.2 (canvas-web 0.24.2)
**PR:** [#46](https://github.com/martinmayer-tech/event-storming/pull/46). The north-star skill sets the link in its post-merge commit.

## What changed

- Each open of the History panel resets its older page load state.
- A close during an older page load no longer leaves **Load older** disabled.
- ADR-0060 records the decision.

## Why

After such a close, older history stayed out of reach until a page reload.

## Deviations

- The design gained the scratch browser check path before P1.

## Validation results

- The clean clone passed 1053 tests and skipped 1. Playwright passed 40.
- In Chromium, a held older page request and a reopen left **Load older** usable. It loaded 55 unique rows.

## Skipped phases

None.
