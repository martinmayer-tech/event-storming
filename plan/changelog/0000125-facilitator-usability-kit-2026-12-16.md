# Changelog (0000125-facilitator-usability-kit, 16 DEC 2026)

**Feature:** Facilitator usability kit
**Version:** 0.24.78 (canvas-web 0.24.33)
**PR:** [#126](https://github.com/martinmayer-tech/event-storming/pull/126). The north-star skill sets the link in its post-merge commit.

## What changed

- `docs/usability/test-plan.md` sets goals, participants, setup, tasks, measures, and ethics for one round of five sessions.
- `docs/usability/session-script.md` guides the moderator through each tutorial step and five further tasks.
- `docs/usability/findings-template.md` records results with participant codes.
- A canvas-web test fails when the script misses a tutorial step id. ADR-0140 records the choice.

## Why

The eighth goal asks to prepare usability testing with real facilitators. The human recruits and runs the sessions.

## Deviations

- The suite ran in the working tree. The clean clone had no `node_modules`.

## Validation results

- The full suite passed 1,180 tests with 0 failures. sync-server skipped 71 database tests.
- A script with one step id removed failed the guard test.

## Skipped phases

None.
