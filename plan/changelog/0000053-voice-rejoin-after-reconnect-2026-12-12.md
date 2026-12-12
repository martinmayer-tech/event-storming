# Changelog (0000053-voice-rejoin-after-reconnect, 12 DEC 2026)

**Feature:** Voice rejoin after reconnect
**Version:** 0.24.8 (canvas-web 0.24.8)
**PR:** [#55](https://github.com/martinmayer-tech/event-storming/pull/55). The north-star skill sets the link in its post-merge commit.

## What changed

- The voice manager reads the canvas link status through an optional `onStatus` on its transport.
- Each return to `connected` sends `voice-join` again. A roster with a new peer id closes the old links before the manager relinks.
- A stopped session ends voice with "Voice is unavailable" and stops the microphone.
- ADR-0069 records the decision.

## Why

The sync server closes each canvas connection when its token expires, about every 5 minutes. The close dropped the person from the voice roster, and the browser never joined again. Voice went silent while the panel still read joined.

## Deviations

- The U1 edit also carried the REQ-002 stop handling. The REQ-002 test failed first in the U1 RED run.
- New roadmap row 0000059 fixes the canvas-web coverage counts, which the docs pass found.

## Validation results

- The clean clone passed 1070 tests and skipped 1. Playwright passed 40.
- A browser check closed one link on the server. The old code left that person out of voice. The new code relinked within 1,494 ms.

## Skipped phases

None.
