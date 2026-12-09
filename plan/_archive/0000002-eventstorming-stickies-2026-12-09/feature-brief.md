---
title: "Feature Brief - EventStorming stickies"
summary: "The eight EventStorming sticky types, with edit, move, and delete."
status: "approved"
version: "0.1.0"
---
# Feature Brief - EventStorming stickies

**Feature ID:** 0000002-eventstorming-stickies

## Business Goal

An EventStorming map needs the standard notation. Collaborators must place each of the eight sticky types, then edit, move, and delete them. Every change reaches the other clients within 1 s.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Sticky kinds in the model | As a developer, I set the kind, text, and position of a sticky or delete it, so that every client holds one map | must-have | 1 |
| Kind palette and legend | As a facilitator, I pick a sticky kind and read a legend, so that the map follows EventStorming notation | must-have | 1 |
| Edit, move, and delete | As a collaborator, I edit, drag, and delete stickies, so that the map changes as the discussion goes | must-have | 1 |
| Shared changes | As a facilitator, I see a collaborator's edit, move, and delete, so that we keep one map | must-have | 1 |

## Waves

| Wave | Features Included | Ships When |
|------|-------------------|------------|
| 1 | All four | All tests pass in CI |

## Target Architecture

### Components

| Component | Type | New or Existing | Responsibility |
|-----------|------|-----------------|---------------|
| board-model | component-pack | existing | Sticky kinds and the update, move, and delete operations |
| canvas-web | microfrontend | existing | Palette, legend, drag, edit, and delete |

### Data Ownership

| Data Store | Owner Component | Shared With |
|------------|----------------|-------------|
| Canvas document | sync-server | canvas-web (through the Yjs protocol) |

### Integration Points

| From | To | Method | Contract |
|------|-----|--------|----------|
| canvas-web | sync-server | WebSocket (Hocuspocus protocol) | Schema from board-model, with the new `kind` field |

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
- Eight sticky kinds with colour, size, and a text label.
- Edit text and kind, move by drag or by position fields, and delete.
- A legend of the kinds on the page.

### Out of Scope
- Pan and zoom (row 3).
- Technology notes and phases (row 10).

### Deferred
- Full keyboard coverage and axe checks (row 11). Blocks the accessibility quality-bar claim.

## Non-Functional Requirements

| NFR | Target | Measurement |
|-----|--------|-------------|
| Latency | A change shows in a second client within 1 s | Playwright two-client test |
| Security | `kind` takes one of eight values | Unit tests |

## Constraints and Assumptions

### Constraints
- The north star fixes the stack.

### Assumptions
- The DDD Crew legend matches eventstorming.com guidance closely enough.

## Scenario Paths

**Happy path:**

> A facilitator adds a "Command" sticky. A collaborator sees it and moves it. The facilitator sees the move.

**First-run path:**

> Stickies with no `kind` show as domain events.

**Error / sad path:**

> A delete and a concurrent edit converge on the delete in both clients.

**Cross-session continuity:**

> A reload restores the map from the sync server.

## Acceptance Criteria

- [ ] Each sticky holds one of eight kinds and shows its kind name.
- [ ] Edit, move, and delete reach a second client within 1 s.
- [ ] Concurrent edits converge in every client.
