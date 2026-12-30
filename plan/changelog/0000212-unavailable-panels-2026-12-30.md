# Changelog (0000212-unavailable-panels, 30 Dec 2026)

**Feature:** Chat says what Voice says while the proximity service is missing
**Version:** 0.59.0
**PR:** [#254](https://github.com/martinmayer-tech/event-storming/pull/254). The north-star skill sets the link in its post-merge commit.

## What changed

- Chat reads "Chat is unavailable right now. Everything else on the board still works." in a status line.
- The message box and **Send** turn off, and the counter goes. A failed send still shows as an alert.
- The intros of Chat and Voice follow one pattern and say "board".
- The side column starts below the top bar, which wraps on a narrow window, so no panel slides under it.

## Why

On the live server at 0.58.0, with no proximity service, Chat kept its box and slid under the top bar.

## Deviations

None

## Validation results

- chat-panel and voice-panel tests pass. Screenshots at 370 px and on desktop show both panels below the top bar.

## Skipped phases

None
