---
title: "Feature Brief - Tutorial actions survive a reload"
summary: "The saved tutorial progress holds the actions of the current step, so a reload keeps a finished step finished."
status: "approved"
version: "0.22.0"
---
# Feature Brief - Tutorial actions survive a reload

**Feature ID:** 0000031-tutorial-reload-events

## Business Goal

The fifth goal asks that tutorial actions survive a reload. Today a reload clears the share, history, chat, and voice actions. The learner must then repeat a step that was already complete.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Saved step actions | As a learner, I reload the page after an action, so that the step I finished stays finished | must-have | 1 |
| Older records | As a returning learner, my saved step from an older version still loads, so that I keep my place | must-have | 1 |

## Waves

One wave.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `canvas-web` | Progress version 3 holds `events` and `heard`. The panel saves them and merges them with the page state. |
| `e2e` | A reload after **History** keeps the history step complete. |

### Data Ownership

- `canvas-web` owns tutorial progress in localStorage. The sync server stores nothing new.

## Stack

No new library.

## Scope Boundaries

### In Scope

- Progress version 3 with `events` and `heard`.
- Loading version 1 and 2 records with no events and heard false.

### Out of Scope

- Progress across browsers (row 0000032).
- Any server change.

### Deferred

- Progress on the sync server: row 0000032.

## Non-Functional Requirements

| NFR | Target | Measurement |
|-----|--------|-------------|
| Size | A stored record holds at most 3 event names | Unit test |
| Latency | The step shows "Step complete" within 1 s of the panel opening after a reload | Browser test |

## Scenario Paths

**Happy path:**

> The learner opens History at the history step and reloads. The step still shows "Step complete".

**First-run path:**

> A learner with no saved progress starts at the welcome step with no events.

**Error / sad path:**

> A broken record loads as no progress. A full storage keeps progress in memory only.

**Cross-session continuity:**

> A reload restores the step, its events, and the heard state. Sign-out clears them.

## Acceptance Criteria

- [ ] Progress saves the distinct event names of the current step and the heard state, and loads them after a reload.
- [ ] Version 1 and 2 records load with no events and heard false.
- [ ] In a browser, the history step stays complete after a reload.
