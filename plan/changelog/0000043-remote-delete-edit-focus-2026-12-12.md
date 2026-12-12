# Changelog (0000043-remote-delete-edit-focus, 12 DEC 2026)

**Feature:** Edit focus after a remote delete
**Version:** 0.24.1 (canvas-web 0.24.1)
**PR:** [#45](https://github.com/martinmayer-tech/event-storming/pull/45). The north-star skill sets the link in its post-merge commit.

## What changed

- When another person deletes the sticky under edit, the edit form closes and the live region reads "Another person deleted {label}".
- If focus fell to the page body, it moves to the next sticky's **Edit** button, or to **Sticky text**.
- Focus on any other control stays where it was.
- ADR-0059 records the decision.

## Why

A remote delete removed the form under the person's cursor. Focus fell to the page body with no message, so keyboard and screen reader users lost their place.

## Deviations

- None.

## Validation results

- The clean clone passed 1052 tests and skipped 1. Playwright passed 40.
- In two Chromium browsers, each remote delete moved focus as designed. axe-core found 0 serious or critical violations.

## Skipped phases

None.
