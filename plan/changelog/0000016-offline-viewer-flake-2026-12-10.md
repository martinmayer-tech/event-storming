# Changelog (0000016-offline-viewer-flake, 10 DEC 2026)

**Feature:** Offline viewer test wait
**Version:** 0.7.0
**PR:** [#9](https://github.com/martinmayer-tech/event-storming/pull/9)

## What changed

- The offline browser tests wait until the local copy holds the role and the document state. Only then do they cut the sync link.
- A new helper, `localCopyState`, reads the stored role and update count from IndexedDB.
- Quirk Q-15 in `src/e2e/docs/quirks.md` records the wait.

## Why

End-to-end tests failed on main after PR #8. The page creates the local copy first and writes the role and state later. A slow runner cut the link between those steps.

## Deviations

None

## Validation results

- Before the fix, the viewer spec failed 5 of 16 repeats under load. After it, the offline file passed 100 of 100.
- 576 tests pass and 1 skips. Lint and type checks pass.

## Skipped phases

None
