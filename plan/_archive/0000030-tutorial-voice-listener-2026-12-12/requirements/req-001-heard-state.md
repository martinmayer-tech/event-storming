---
title: "Requirement: REQ-001 - Heard state"
summary: "The voice manager reports when a nearby browser receives the learner's audio."
status: "active"
version: "0.21.0"
---
# Requirement: REQ-001 - Heard state

**Feature:** 0000030-tutorial-voice-listener
**Source:** US-001
**Priority:** must-have

## User Story

As a learner in voice, my browser knows when a nearby person gets my audio, so the tutorial knows someone hears me.

## Functional Requirements
- Component: canvas-web.
- `VoicePeerConnection` gains `getStats(): Promise<RTCStatsReport>`.
- The joined state gains `heard: boolean`. It starts false on join.
- While joined, the manager polls `getStats()` on each `connected` link every `VOICE_HEARD_INTERVAL_MS` (1,000 ms).
- `heard` turns true when Mute is off and one link lists a record with `type` `remote-inbound-rtp` and `kind` `audio`.
- `heard` turns false when Mute turns on, or when no polled link lists such a record.
- A stats call that rejects counts as no record for that link.
- `leave` and an error stop the poll.
- The state object changes only when `heard` changes, so subscribers see no extra calls.

## Acceptance Criteria
- [ ] AC-1: A receiver report sets heard
  - Given a joined manager with one connected link
  - When a poll finds an audio `remote-inbound-rtp` record on that link
  - Then the state holds `heard: true`
- [ ] AC-2: No report, a failed call, or Mute keeps heard false
  - Given a joined manager with one connected link
  - When the stats hold no such record, or the call rejects, or Mute is on
  - Then the state holds `heard: false`
- [ ] AC-3: Leave stops the poll
  - Given a joined manager that polls
  - When the learner leaves voice
  - Then no further `getStats` call happens

## Dependencies
- None

## Input Validation

- [ ] Input source: the browser `RTCStatsReport` of each link
- [ ] Allowed character pattern: not applicable. The check compares `type` and `kind` to fixed strings.
- [ ] maximum length: the report holds at most a few dozen records per link
- [ ] Failure behaviour: a rejected call or an odd record counts as not heard
- [ ] Logging policy: raw value not logged
