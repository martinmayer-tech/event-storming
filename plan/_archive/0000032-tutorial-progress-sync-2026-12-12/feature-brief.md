---
title: "Feature Brief - Tutorial progress on the sync server"
summary: "The sync server keeps each person's tutorial progress per canvas, so it follows them to any browser."
status: "approved"
version: "0.23.0"
---
# Feature Brief - Tutorial progress on the sync server

**Feature ID:** 0000032-tutorial-progress-sync

## Business Goal

The fifth goal asks tutorial progress to follow the person. Today each browser keeps its own copy in localStorage. A learner who opens the canvas on another computer starts the tutorial again.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Server progress | As a learner, I open the canvas in another browser, so that the tutorial resumes at my saved step | must-have | 1 |
| Progress routes | As a canvas member, I read and write only my own progress record, so that no one else sees or changes it | must-have | 1 |
| Local fallback | As a learner on a failing network, I keep my progress in the browser, so that the tutorial still works | must-have | 1 |

## Waves

One wave.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `sync-server` | Migration 005 adds `tutorial_progress`. Memory and Postgres stores. `GET` and `PUT /tutorial-progress` for humans. |
| `canvas-web` | A progress client. The page start pulls the server record into localStorage. Each save also goes to the server. |
| `e2e` | A second browser context resumes at the saved step. |

### Data Ownership

- `sync-server` owns the server record, one per subject and canvas.
- `canvas-web` owns the browser copy and the record format (ADR-0044).

## Stack

No new library.

## Scope Boundaries

### In Scope

- The table, the stores, and the two routes.
- The client, the page start pull, and the save push.
- A first upload of a browser record when the server holds none.

### Out of Scope

- Live push of progress between two open browsers.
- Deleting a server record from the app.

### Deferred

- None.

## Non-Functional Requirements

| NFR | Target | Measurement |
|-----|--------|-------------|
| Size | The server refuses a record over 256 KiB with 400 `body-too-large` | Integration test |
| Latency | The page start waits at most 2 s for the server record | Unit test with a fake clock |
| Isolation | A caller reads and writes only its own subject's record | Integration test |

## Scenario Paths

**Happy path:**

> The learner reaches the history step in one browser. A second browser opens the canvas at the history step.

**First-run path:**

> A person with no record anywhere starts at the welcome step.

**Error / sad path:**

> A failed or slow server call leaves the browser copy in charge.

**Cross-session continuity:**

> A new browser or a fresh sign-in restores the step, its actions, and the heard state.

## Acceptance Criteria

- [ ] The sync server stores one progress record per subject and canvas, through `PUT`, and returns it through `GET`.
- [ ] Agents, non-members, and bad records get refusals. No caller reaches another person's record.
- [ ] The page start pulls the server record into the browser, and each save pushes to the server.
- [ ] A server failure leaves the browser copy working.
- [ ] In a second browser context, the tutorial resumes at the saved step.
