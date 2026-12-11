---
title: "Feature Brief - EventStorming session tutorial"
summary: "The tutorial walks through the rest of an eventstorming.com session, from the timeline to technology notes."
status: "approved"
version: "0.18.0"
---
# Feature Brief - EventStorming session tutorial

**Feature ID:** 0000027-tutorial-eventstorming

## Business Goal

The fourth goal asks for a tutorial that teaches an EventStorming session by doing each step on a real canvas. Row 0000026 shipped the engine and chaotic exploration. This row adds the rest of the session in eventstorming.com order, through Process Modelling and Software Design, and ends with a technology note.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Big Picture steps | As a facilitator, I arrange the timeline and add people, systems, and hotspots, so that I can run a Big Picture session | must-have | 1 |
| Process and design steps | As a modeller, I add commands, policies, read models, and aggregates in their phases, so that I learn the later formats | must-have | 1 |
| Technology note step | As an architect, I attach a technology note to a sticky, so that the map records how the system works | must-have | 1 |
| Stable saved progress | As a learner, I keep my place when the tutorial gains steps, so that an update costs no work | must-have | 1 |

## Waves

One wave. Every step uses the 0000026 engine.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `canvas-web` | Ten steps, a section name per step, a note flag in the snapshot, and progress version 2 with a step id |
| `e2e` | Two browsers: the learner follows the new steps, and the peer adds the hotspot |

### Data Ownership

- `canvas-web` owns tutorial progress in localStorage, as ADR-0038 sets.

## Stack

No new library.

## Scope Boundaries

### In Scope

- Ten steps from the timeline arrangement to the technology note.
- Section names in the panel.
- Progress version 2 and the version 1 mapping.

### Out of Scope

- Collaboration steps (row 0000028) and proximity steps (row 0000029).
- Steps for a walkthrough or reverse narrative. No canvas state can show them.
