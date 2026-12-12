# Changelog (0000036-tutorial-progress-snapshot-size, 12 DEC 2026)

**Feature:** Progress on large canvases
**Version:** 0.24.0 (canvas-web 0.23.2)
**PR:** [#38](https://github.com/martinmayer-tech/event-storming/pull/38). The north-star skill sets the link in its post-merge commit.

## What changed

- A progress record over 256 KiB now goes to the server with no start stickies and a `trimmed` flag. The step, events, and heard state still sync.
- The browser copy keeps the full start.
- At page start, a trimmed server record for the browser's own step keeps the browser start.
- When the panel opens on a trimmed start, it takes a fresh snapshot of the canvas as the start.
- A closed panel no longer announces a false "Step complete" for a trimmed start.
- ADR-0050 records the decision.

## Why

On a canvas of about 2,470 stickies or more, every progress save failed with 400 `body-too-large`, and the error went unseen.

## Deviations

- None.

## Validation results

- The clean clone passed 1027 tests and skipped 1. Playwright passed 40.
- On a canvas of 3,000 stickies, 19 saves answered 204 at most 135 bytes each, and a second browser resumed the step.

## Skipped phases

None.
