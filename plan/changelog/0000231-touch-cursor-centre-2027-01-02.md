# Changelog (0000231-touch-cursor-centre, 02 Jan 2027)

**Feature:** A touch device shares the centre of its view, and one name per person (0000231 and 0000232)
**Version:** 0.65.0
**PR:** [#287](https://github.com/martinmayer-tech/event-storming/pull/287). The north-star skill sets the link in its post-merge commit

## What changed

- On a phone or a tablet, others see your cursor at the centre of your view. It follows each pan and zoom, and allows for the on-screen keyboard.
- A finger never moves or hides the cursor, so it no longer jumps with each tap, drag, and pinch.
- A mouse or a pen keeps its cursor as before, also on a laptop with a touch screen.
- Each person shows under their username everywhere. The voice icon now reads the username, as the people list, chat, history, and cursors do.
- A username longer than 20 characters shows cut with an ellipsis under its voice icon.
- The tooltip of a person's avatar in the top bar reads the username with the first and last name in brackets. The Team page still shows the first and last name.
- The roadmap holds the twenty-second goal in ten bundles, from a general item model to AI help.
- ADR-0237, ADR-0238, and ADR-0239 record the choices. ADR-0218 gets a revision, as ADR-0239 replaces its first-name label.

## Why

On 2027-01-02 the human tested the live server at 0.64.0 on a phone. The cursor didn't track, and one account showed under two names. The human decided that the username is the name people see across the board.

## Validation results

- Unit tests cover the touch-only test, the touch filter, the centre of the shown canvas, the username label, and the full name.
- A Chromium browser spec opens a phone page beside a desktop page. The phone's cursor shows with no touch, a tap moves nothing, and a two-finger pan moves it by the pan. The avatar tooltip reads "bob (Bob Test)".
- Local runs covered the changed suites only. CI runs the full suite and the browser matrix.
