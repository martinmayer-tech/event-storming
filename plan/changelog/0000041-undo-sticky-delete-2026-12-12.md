# Changelog (0000041-undo-sticky-delete, 12 DEC 2026)

**Feature:** Undo sticky delete
**Version:** 0.24.0 (canvas-web 0.24.0)
**PR:** [#43](https://github.com/martinmayer-tech/event-storming/pull/43). The north-star skill sets the link in its post-merge commit.

## What changed

- After a delete, an editor sees an **Undo delete** button above the sticky list.
- The button, Ctrl+Z, or Cmd+Z restores the latest sticky this page deleted, with its id, kind, text, note, and position.
- The keys do nothing inside a text field. Viewers see no button.
- Focus moves to the restored sticky's **Edit** button. The live region reads "Deleted" and "Restored" with the sticky's label.
- Deletes from other browsers and local moves never undo.
- ADR-0056 records the decision.

## Why

One click on **Delete** removed a sticky for every participant, with no way back. A misclick lost the text and note.

## Deviations

- None.

## Validation results

- The clean clone passed 1047 tests and skipped 1. Playwright passed 40.
- In two Chromium browsers, the restore reached the second browser with its note and position. axe-core found 0 serious or critical violations.

## Skipped phases

None.
