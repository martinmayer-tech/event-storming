# Changelog (0000030-tutorial-voice-listener, 12 DEC 2026)

**Feature:** Voice step with a listener
**Version:** 0.21.0
**PR:** pending. The north-star skill sets the link in its post-merge commit.

## What changed

- The voice step completes only once a second person in voice near the learner receives the learner's audio.
- The voice manager polls the WebRTC stats of each connected link every second. An audio receiver report with Mute off sets `heard`.
- The page keeps the first heard state, so **Leave voice** never undoes a finished step.
- Joining voice alone leaves the step open. **Skip step** stays.
- The change removes `voice-joined` and `onVoiceJoined`. ADR-0043 records the change and supersedes part of ADR-0041.

## Why

The fifth goal asks for a voice step that completes when a second person hears the learner.

## Deviations

- The page keeps the first heard state. The browser test showed that the live state disabled **Next** after **Leave voice**.

## Validation results

- Pending P3.

## Skipped phases

None.
