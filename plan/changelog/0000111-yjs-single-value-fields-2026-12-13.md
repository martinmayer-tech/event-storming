# Changelog (0000111-yjs-single-value-fields, 13 DEC 2026)

**Feature:** Yjs single-value fields
**Version:** 0.24.66 (board-model 0.16.8)
**PR:** [#113](https://github.com/martinmayer-tech/event-storming/pull/113). The north-star skill sets the link in its post-merge commit.

## What changed

- The schema check refuses a sticky field, stickies entry, or `canvas` key whose Yjs item holds more than one value. ADR-0127 records the rule.
- The sync server update check gains the rule over REST and Yjs.
- The board-model contract states the refusal texts.

## Why

The check read each field with `Y.Map.get`, which returns only the last value of an item. A forged update hid 100 KB behind a short value and passed. That broke security finding S-005 and the ADR-0020 text limit.

## Deviations

None.

## Validation results

- The clean clone passed 1223 tests and skipped 1. Playwright passed 40.
- The hunt probe saw every forged update refused, and a one-value control update passed.

## Skipped phases

None.
