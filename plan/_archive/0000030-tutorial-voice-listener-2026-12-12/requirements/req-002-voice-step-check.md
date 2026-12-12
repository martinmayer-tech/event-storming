---
title: "Requirement: REQ-002 - Voice step check"
summary: "The voice step completes only when a second person hears the learner."
status: "active"
version: "0.21.0"
---
# Requirement: REQ-002 - Voice step check

**Feature:** 0000030-tutorial-voice-listener
**Source:** US-002
**Priority:** must-have

## User Story

As a learner, I complete the voice step only when a second person hears me, so that I know proximity voice works.

## Functional Requirements
- Component: canvas-web, with a browser test in e2e.
- `TutorialActivity` gains `heard: boolean`. `NO_ACTIVITY` holds `heard: false`.
- `voice-joined` leaves `TutorialEvent`, and `onVoiceJoined` leaves `voice.ts`.
- `voice-nearby` passes only when `activity.heard` is true.
- The step body asks the learner to bring a second person near and to keep Mute off.
- `CanvasPage` keeps the first heard state of the voice manager through `onceVoiceHeard`. It passes it to `TutorialPanel` as a `heard` prop. The prop defaults to false.
- Leave voice and Mute never undo a heard state that the page kept.
- The tutorial never calls `join` itself.

## Acceptance Criteria
- [ ] AC-1: Joining alone does not complete the step
  - Given the learner at `voice-nearby`
  - When the activity holds `heard: false`, with any events
  - Then the check fails and the panel shows "Not done yet"
- [ ] AC-2: A listener completes the step
  - Given the learner at `voice-nearby`
  - When the activity holds `heard: true`
  - Then the panel shows "Step complete"
- [ ] AC-3: Two browsers in voice complete the step
  - Given a learner and a second person in voice with view centres within 1,000 canvas units
  - When the second browser receives the learner's audio
  - Then the learner's panel shows "Step complete" within 10 s

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: the voice manager state
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: a manager without a joined state gives `heard: false`
- [ ] Logging policy: raw value not logged
