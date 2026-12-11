---
title: "Feature Brief - Tutorial engine and first steps"
summary: "A tutorial panel teaches chaotic exploration on a real canvas and checks each step against the canvas state."
status: "approved"
version: "0.17.0"
---
# Feature Brief - Tutorial engine and first steps

**Feature ID:** 0000026-tutorial-engine

## Business Goal

The fourth goal asks for an interactive tutorial inside the app. People learn by doing each step on a real canvas. This row ships the tutorial engine and the first section of an eventstorming.com Big Picture session: chaotic exploration of domain events. Rows 24 to 26 add more steps to the same engine.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Tutorial engine | As a person new to EventStorming, I follow steps that check my canvas work, so that I learn by doing | must-have | 1 |
| Chaotic exploration steps | As a facilitator, I learn to set Big Picture, add domain events, and arrange them, so that I can start a session | must-have | 1 |
| Tutorial panel | As a collaborator, I open, follow, and close the tutorial by mouse or keyboard, so that every person can use it | must-have | 1 |
| Saved progress | As a learner, I reload the page and keep my step, so that an interruption costs no work | must-have | 1 |

## Waves

One wave. The panel, the steps, and the progress store share one engine.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `canvas-web` | A tutorial engine module, six steps, a progress store in localStorage, and a Tutorial panel in the header |
| `e2e` | Two browsers on one canvas: one follows the tutorial and the other sees the same stickies. An axe check covers the open panel |

### Data Ownership

- `canvas-web` owns tutorial progress in browser localStorage. The server and the Yjs document hold no tutorial data.

### Integration Points

- The engine reads the stickies and the phase from the session Yjs document.

## Stack

No new library.

## Scope Boundaries

### In Scope

- The engine, the six steps, the panel, and saved progress.

### Out of Scope

- The later EventStorming steps (row 24), collaboration steps (row 25), and proximity steps (row 26).
- A tutorial for agents. Agents use the API reference.
