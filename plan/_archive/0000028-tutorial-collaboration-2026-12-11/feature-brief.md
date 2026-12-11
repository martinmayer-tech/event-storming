---
title: "Feature Brief - Collaboration tutorial"
summary: "The tutorial teaches sharing a canvas, the presence list, and the edit history by doing each step."
status: "approved"
version: "0.19.0"
---
# Feature Brief - Collaboration tutorial

**Feature ID:** 0000028-tutorial-collaboration

## Business Goal

The fourth goal asks the tutorial to teach the collaboration features by doing each step on a real canvas. Rows 0000026 and 0000027 teach the EventStorming session. This row teaches how a group shares a canvas, sees who is present, and reads the edit history.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Collaboration section | As a learner, I reach a Collaboration section after the technology step, so that I learn to work with others | must-have | 1 |
| Share step | As a canvas owner, I invite a person from the tutorial, so that I learn how to share a canvas | must-have | 1 |
| Presence step | As a facilitator, I see a second person arrive in the presence list, so that I know who is in the session | must-have | 1 |
| History step | As a learner, I open the edit history, so that I learn who changed what | must-have | 1 |

## Waves

One wave. Every step uses the 0000026 engine with a new activity input.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `canvas-web` | Four steps in a Collaboration section, tutorial events from the share and history panels, and a person count from presence |
| `e2e` | Two people: the owner invites a second person, who opens the canvas, and the owner opens History |

### Data Ownership

- `canvas-web` owns tutorial progress in localStorage, as ADR-0038 sets. Tutorial events stay in page memory.
- `sync-server` keeps owning access lists, presence, and history. The tutorial only reads what the page already shows.

## Stack

No new library.

## Scope Boundaries

### In Scope

- Four steps: an intro, share the canvas, see who is here, and read the history.
- Tutorial events for a sent invite and an opened History panel.
- A person count from the presence push.

### Out of Scope

- Proximity chat and voice steps (row 0000029).
- Agent tokens. The tutorial teaches people, not agents.
- Any server change.
