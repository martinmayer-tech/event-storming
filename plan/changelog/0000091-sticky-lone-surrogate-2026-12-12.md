# Changelog (0000091-sticky-lone-surrogate, 12 DEC 2026)

**Feature:** Sticky lone surrogate
**Version:** 0.24.46 (board-model 0.16.5)
**PR:** [#93](https://github.com/martinmayer-tech/event-storming/pull/93). The north-star skill sets the link in its post-merge commit.

## What changed

- `parseStickyInput` refuses sticky text or a note that holds a lone surrogate. The routes answer 400 `invalid-sticky`.
- `parseCanvasJson` refuses an import with a lone surrogate in text or a note.
- The board-model contract, the OpenAPI spec, the agent guide, and the living docs state the rule. ADR-0107 records it.

## Why

A lone surrogate is not valid Unicode. The server stored it, and a later read returned the replacement character. So the stored text differed from the text the client sent.

## Deviations

- None.

## Validation results

- The clean clone passed 1192 tests and skipped 1. Playwright passed 40.
- A probe against a real server showed 201 on the old code and 400 on the new code.

## Skipped phases

None.
