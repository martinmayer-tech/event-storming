---
title: "Feature Brief - Proximity chat and voice tutorial"
summary: "The tutorial teaches proximity text chat and proximity voice by doing each step."
status: "approved"
version: "0.20.0"
---
# Feature Brief - Proximity chat and voice tutorial

**Feature ID:** 0000029-tutorial-proximity

## Business Goal

The fourth goal asks the tutorial to teach proximity chat and proximity voice by doing each step on a real canvas. Row 0000028 taught sharing, presence, and history. This row completes the goal with the two proximity features.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Proximity section | As a learner, I reach a Proximity section after the history step, so that I learn how nearness works on the canvas | must-have | 1 |
| Chat step | As a learner, I send a chat message to the people near my view, so that I learn proximity chat | must-have | 1 |
| Voice step | As a learner, I join voice, so that I learn to talk with the people near me | must-have | 1 |

## Waves

One wave. Every step uses the activity input of ADR-0040.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `canvas-web` | Three steps in a Proximity section, a `chat-sent` event from the chat panel, and a `voice-joined` event from the voice manager |
| `e2e` | One browser with fake media: the learner sends a chat message and joins voice from the tutorial |

### Data Ownership

- `canvas-web` owns tutorial progress in localStorage. Tutorial events stay in page memory.
- `sync-server` keeps owning chat messages and voice signalling.

## Stack

No new library.

## Scope Boundaries

### In Scope

- Three steps: an intro, send a chat message, and join voice.
- Two tutorial events: `chat-sent` and `voice-joined`.

### Out of Scope

- A step that needs a second person to hear the learner.
- Any server change.
