# Changelog (0000031-tutorial-reload-events, 12 DEC 2026)

**Feature:** Tutorial actions survive a reload
**Version:** 0.22.0
**PR:** [#32](https://github.com/martinmayer-tech/event-storming/pull/32). The north-star skill sets the link in its post-merge commit.

## What changed

- Tutorial progress in localStorage moves to version 3. It holds the distinct event names of the current step and the heard state.
- A reload keeps a finished share, history, chat, or voice step complete.
- A step change empties the stored events and keeps the heard state.
- Version 1 and 2 entries load with no events and heard false.
- ADR-0044 records the record shape.

## Why

The fifth goal asks that tutorial actions survive a reload, so the learner never repeats a finished step.

## Deviations

- The P1 test impact scan missed a progress literal in `history-panel.test.tsx`. U2 updated it.

## Validation results

- Chromium: the stored entry held `events: ["chat-sent"]` and no message text.
- After a reload, the chat step showed "Step complete" in 234 ms. A version 2 entry loaded at its step.
- The clean clone passed 977 tests and skipped 1. Playwright passed 39 tests.

## Skipped phases

None.
