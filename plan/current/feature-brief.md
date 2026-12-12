---
title: "Feature Brief - Voice step with a listener"
summary: "The tutorial voice step completes only when a second person hears the learner."
status: "approved"
version: "0.21.0"
---
# Feature Brief - Voice step with a listener

**Feature ID:** 0000030-tutorial-voice-listener

## Business Goal

The fifth goal asks for a voice step that completes when a second person hears the learner. Today the step completes on **Join voice**, so it proves only that the microphone opened. The new check proves that the learner's audio reached another browser.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Heard signal | As a learner in voice, my browser knows when a nearby person receives my audio, so that the tutorial can tell that someone hears me | must-have | 1 |
| Voice step check | As a learner, I complete the voice step only when a second person hears me, so that I know proximity voice works | must-have | 1 |

## Waves

One wave.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `canvas-web` | The voice manager reads link stats and reports `heard`. The tutorial activity gains `heard`, and the voice step checks it. |
| `e2e` | Two browsers with fake media join voice near each other. The learner's voice step completes. |

### Data Ownership

- `canvas-web` owns tutorial progress in localStorage. The heard state stays in page memory.
- `sync-server` keeps owning voice signalling. It gets no change.

## Stack

No new library.

## Scope Boundaries

### In Scope

- A `heard` flag in the joined voice state.
- A `heard` field in the tutorial activity, and a voice step that checks it.
- New step text that asks the learner to bring a second person near.

### Out of Scope

- Any server or signalling change.
- A "someone hears you" label in the voice panel.

### Deferred

- Tutorial actions that survive a reload: row 0000031.

## Non-Functional Requirements

| NFR | Target | Measurement |
|-----|--------|-------------|
| Latency | The step shows "Step complete" within 10 s of the second person joining near | Browser test with fake media |
| Cost | One `getStats` call per link each second while joined | Unit test with a fake timer |

## Scenario Paths

**Happy path:**

> Two people join voice within 1,000 units, and the learner stays unmuted. The step completes once the other browser reports the learner's audio.

**First-run path:**

> A learner alone in voice sees "Not done yet" and the hint. **Skip step** stays.

**Error / sad path:**

> A blocked microphone, a failed stats call, or a muted learner leaves the step incomplete with no new error.

**Cross-session continuity:**

> A reload restores the step. The learner joins voice again, because the heard state lives in page memory.

## Acceptance Criteria

- [ ] The joined state reports `heard: true` only while the learner has Mute off and a connected link holds an audio `remote-inbound-rtp` record.
- [ ] The voice step completes only when `heard` is true. Joining voice alone no longer completes it.
- [ ] Two browsers in voice near each other complete the learner's voice step in a browser test.
