# Changelog (0000028-tutorial-collaboration, 11 DEC 2026)

**Feature:** Collaboration tutorial
**Version:** 0.19.0
**PR:** [#28](https://github.com/martinmayer-tech/event-storming/pull/28). The north-star skill sets the link in its post-merge commit.

## What changed

- The tutorial grows from 16 to 20 steps. A Collaboration section sits before the finish.
- The share step completes when the owner sends an invite from **Share**.
- The presence step completes when a second person is on the canvas. Agents do not count.
- The history step completes when the learner opens **History**.
- Step checks read a new activity input with a person count and the tutorial events since the step began.
- Tutorial events hold a name only and stay in page memory. Stored progress keeps version 2.
- ADR-0040 records the activity input.

## Why

The fourth goal asks the tutorial to teach the collaboration features by doing each step. Sharing, presence, and history leave no trace in the canvas document, so the checks needed a second input.

## Deviations

- U3 also wrote the presence page test in `tutorial-panel.test.tsx`. The execution plan lists it.

## Validation results

- Chromium with two signed-in people: an invite completed the share step in 68 ms, and an agent did not.
- The presence step completed 2 ms after the second person connected.
- Opening **History** completed the history step. A reload cleared the events.
- A stored finish step from 0000027 opened at step 20 of 20.
- axe-core found no serious or critical issue with the panel open.
- The clean clone passed 956 tests and skipped 1.

## Skipped phases

None.
