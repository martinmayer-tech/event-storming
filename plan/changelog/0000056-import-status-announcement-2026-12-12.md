# Changelog (0000056-import-status-announcement, 12 DEC 2026)

**Feature:** Import status announcement
**Version:** 0.24.11 (canvas-web 0.24.11)
**PR:** [#58](https://github.com/martinmayer-tech/event-storming/pull/58). The north-star skill sets the link in its post-merge commit.

## What changed

- The Canvas file group holds an empty `aria-live="polite"` region from the first render.
- A successful import adds the role `status` result line inside that region.
- At rest the page keeps one role `status` element, the connection line.
- ADR-0072 records the decision.

## Why

The import status line carried `hidden` until an import succeeded. It entered the accessibility tree with its text already set, so many screen readers announced nothing.

## Deviations

- The first design kept the role `status` line in the tree, empty, at all times. That gave the page two role `status` elements at rest and broke tests that read the connection line. The design now uses a live region that holds the line.

## Validation results

- The clean clone passed 1079 tests and skipped 1. Playwright passed 40.
- A browser check found the live region before an import and the result line inside it after. The old code had no region in the tree.

## Skipped phases

None.
