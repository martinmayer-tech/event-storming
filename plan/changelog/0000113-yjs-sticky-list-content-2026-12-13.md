# Changelog (0000113-yjs-sticky-list-content, 13 DEC 2026)

**Feature:** Yjs sticky list content
**Version:** 0.24.68 (board-model 0.16.9)
**PR:** [#115](https://github.com/martinmayer-tech/event-storming/pull/115). The north-star skill sets the link in its post-merge commit.

## What changed

- `checkStickyValue` refuses a sticky map whose list part holds a live item, with the rule `sticky holds list content`. ADR-0129 records the choice.
- The board-model contract and the living docs state the rule.

## Why

A forged update could add keyless list items to a sticky map. The field checks read only keyed entries, so 100 KB items passed every sticky limit.

## Deviations

- None.

## Validation results

- The clean clone passed 1227 tests and skipped 1. Playwright passed 40.
- The hunt pass 14 probe saw each forged item type refused.

## Skipped phases

None.
