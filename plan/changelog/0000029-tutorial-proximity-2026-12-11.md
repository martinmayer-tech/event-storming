# Changelog (0000029-tutorial-proximity, 11 DEC 2026)

**Feature:** Proximity chat and voice tutorial
**Version:** 0.20.0
**PR:** [#29](https://github.com/martinmayer-tech/event-storming/pull/29). The north-star skill sets the link in its post-merge commit.

## What changed

- The tutorial grows from 20 to 23 steps. A Proximity section sits before the finish.
- The intro explains that chat and voice reach people within 1,000 canvas units of the view centre.
- The chat step completes when the server accepts a message from **Chat**.
- The voice step completes when the learner joins voice. The tutorial never opens the microphone itself.
- The finish step no longer points to a later section.
- ADR-0041 records the two new events.

## Why

The fourth goal asks the tutorial to teach proximity chat and proximity voice by doing each step. This row completes the goal.

## Deviations

- U2 added `onVoiceJoined` to `voice.ts`, with a test in `voice-manager.test.ts`. The execution plan lists both.
- The tutorial spec sets fake media flags at file level, because Playwright refuses them in a describe group.
- U4 also added the 0000028 `onInvite` and `onOpen` props to the canvas-web interface contract.

## Validation results

- Chromium with fake media: a chat message completed its step in 81 ms, and a person nearby saw it.
- Joining voice completed its step 3 ms after **Leave voice** showed.
- With no microphone grant, "Microphone blocked" showed, and the step stayed open.
- axe-core found no serious or critical issue with the panel open.
- The clean clone passed 962 tests and skipped 1.

## Skipped phases

None.
