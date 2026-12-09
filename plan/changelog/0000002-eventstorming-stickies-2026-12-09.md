# Changelog (0000002-eventstorming-stickies, 09 DEC 2026)

**Feature:** EventStorming stickies
**Version:** 0.2.0
**PR:** [#2](https://github.com/martinmayer-tech/event-storming/pull/2). The north-star skill sets the link in its post-merge commit.

## What changed

- Each sticky has one of 8 EventStorming kinds, from Domain event to Hotspot. Older stickies read as Domain event.
- A palette sets the kind of a new sticky. A legend names every kind with its colour.
- Each kind draws with its own fill and size, and the Hotspot draws as a diamond.
- Facilitators edit the text, kind, and position of a sticky, and delete it.
- A drag on the canvas moves a sticky and writes one update on release.
- A Playwright suite checks that kind, edit, move, and delete changes reach a second browser within 1 second.

## Why

The north star asks for an EventStorming board, not a plain note board. Typed stickies and the legend give facilitators the standard EventStorming grammar.

## Deviations

- One TDD track agent ran the test, code, and refactor steps for each requirement. The build log records the change.
- The e2e spec file is `shared-changes.spec.ts`, not `sticky-changes.spec.ts`. The requirement and the execution plan now match.

## Validation results

- 48 Vitest cases and 6 Playwright cases pass. Lint, type checks, and the build pass.
- Two browsers on the running app verified all 12 acceptance criteria.
- No critical or high security finding is open. Backlog entry 0000013 tracks server-side checks.

## Skipped phases

None
