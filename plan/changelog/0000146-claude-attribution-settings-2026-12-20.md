# Changelog (0000146-claude-attribution-settings, 20 Dec 2026)

**Feature:** Agent attribution settings
**Version:** 0.24.98
**PR:** [#152](https://github.com/martinmayer-tech/event-storming/pull/152). The north-star skill sets the link in its post-merge commit.

## What changed

- `.claude/settings.json` turns off every attribution line of Claude Code (ADR-0163).
- Git tracks that one file and ignores the rest of the folder.

## Why

The commit check refuses attribution lines, and the agent added them by default.

## Deviations

None.

## Validation results

- Clean-clone full suite: 1,343 passed, 0 new failures, 0 inherited.
- The running Claude Code session read the new file and stopped asking for attribution lines.

## Skipped phases

None
