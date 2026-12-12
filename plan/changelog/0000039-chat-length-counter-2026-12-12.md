# Changelog (0000039-chat-length-counter, 12 DEC 2026)

**Feature:** Chat length counter
**Version:** 0.24.0 (canvas-web 0.23.3)
**PR:** [#41](https://github.com/martinmayer-tech/event-storming/pull/41). The north-star skill sets the link in its post-merge commit.

## What changed

- A counter under the chat field shows "N characters left". It counts code points after a trim, as the server does.
- Past 500, the counter reads "N characters over", and the field sets `aria-invalid`.
- The field's description now names the counter and any send error.
- ADR-0053 records the decision.

## Why

A person learnt of the 500-character limit only after pressing **Send**. The error then had no link to the field.

## Deviations

- None.

## Validation results

- The clean clone passed 1038 tests and skipped 1. Playwright passed 40.
- In Chromium, the counter read "2 characters left" and "10 characters over" at the right lengths. axe-core found no violation.

## Skipped phases

None.
