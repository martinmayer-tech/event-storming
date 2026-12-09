---
title: "Feature Brief - Infinite canvas and performance"
summary: "Pan and zoom over a canvas with no edges, with GPU and CI performance suites."
status: "approved"
version: "0.3.0"
---
# Feature Brief - Infinite canvas and performance

**Feature ID:** 0000003-infinite-canvas

## Business Goal

An EventStorming map grows past one screen. Facilitators must pan and zoom across a map of 2,000 stickies with smooth motion. Two automated suites keep that true: one on a MacBook GPU, and one in CI.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Viewport model | As a developer, I convert between screen and canvas points for any pan and zoom, so that every tool places stickies at the right spot | must-have | 1 |
| Pan and zoom | As a facilitator, I pan and zoom the canvas with a mouse, trackpad, or buttons, so that I reach every part of a large map | must-have | 1 |
| Large-map rendering | As a facilitator, I move around a map of 2,000 stickies, so that the motion stays smooth | must-have | 1 |
| GPU performance suite | As a maintainer, I run one command on a MacBook and get a frame-rate report, so that I know the 60 fps target holds | must-have | 1 |
| CI performance gate | As a maintainer, I see CI fail when frame time or sync latency regresses by more than 10%, so that slow code never merges | must-have | 1 |

## Waves

| Wave | Features Included | Ships When |
|------|-------------------|------------|
| 1 | All five | All tests and the CI performance gate pass |

## Target Architecture

### Components

| Component | Type | New or Existing | Responsibility |
|-----------|------|-----------------|---------------|
| canvas-web | microfrontend | existing | Viewport, pan and zoom input, zoom controls, culling, and level of detail |
| e2e | test suite | existing | Seed script, GPU suite, CI suite, and the stored baseline |

### Data Ownership

| Data Store | Owner Component | Shared With |
|------------|----------------|-------------|
| Canvas document | sync-server | canvas-web (through the Yjs protocol) |
| View state (pan and zoom) | canvas-web | none. It stays in the browser and never syncs. |
| Performance baseline | e2e | CI reads it |

### Integration Points

| From | To | Method | Contract |
|------|-----|--------|----------|
| canvas-web | sync-server | WebSocket (Hocuspocus protocol) | Schema from board-model, unchanged |
| e2e seed script | sync-server | WebSocket (Hocuspocus provider) | `board-model` `addSticky` |

## Stack

| Concern | Decision |
|---------|----------|
| Language | TypeScript |
| Runtime | Node.js 22 |
| Framework | Hocuspocus server |
| Frontend | React 19 with Vite, PixiJS 8 |
| Database | none in this feature |
| ORM | none |
| Testing | Vitest, Playwright |
| IaC | none |
| Cloud | none |
| Compute | Docker Compose |
| CI | GitHub Actions |
| Build target | local |

## Scope Boundaries

### In Scope
- Pan by drag on empty canvas and by scroll. Zoom at the pointer with Ctrl or Cmd and the wheel, or a pinch.
- Zoom buttons and a zoom readout. Zoom runs from 10% to 400%.
- Culling of stickies outside the view, and no text below 50% zoom.
- A seed script, the GPU suite with its report, and the CI suite with its baseline and gate.

### Out of Scope
- A shared or saved view.
- Placing new stickies in the current view.
- A minimap.
- Sync latency under injected delay and 20 collaborators (row 6).

### Deferred
- Keyboard pan and zoom on the canvas itself (row 11). The zoom buttons work from the keyboard now.

## Non-Functional Requirements

| NFR | Target | Measurement |
|-----|--------|-------------|
| Frame rate on a MacBook | Mean 58 fps or more, and p95 frame time 20 ms or less, with 2,000 stickies | GPU suite |
| CI regression | Median frame time and sync latency within 110% of the stored baseline | CI suite |

## Constraints and Assumptions

### Constraints
- The north star fixes the stack.
- The session has no MacBook, so the agent cannot run the GPU suite on real hardware.

### Assumptions
- Normalising by an in-page CPU calibration keeps CI noise under 10%.

## Scenario Paths

**Happy path:**

> A facilitator scrolls and zooms across a map of 2,000 stickies, and the motion stays smooth.

**First-run path:**

> A new canvas opens at 100% with the origin at the top left.

**Error / sad path:**

> If WebGL fails to start, the list stays usable and the zoom controls stay disabled.

**Cross-session continuity:**

> The view is local and resets on reload. Stickies stay in the Yjs document.

## Acceptance Criteria

- [ ] Pan and zoom keep the canvas point under the pointer fixed during a zoom.
- [ ] A sticky drag lands at the right canvas point at any zoom.
- [ ] One command on a MacBook writes a GPU frame-rate report.
- [ ] CI fails when frame time or sync latency rises more than 10% over the baseline.
