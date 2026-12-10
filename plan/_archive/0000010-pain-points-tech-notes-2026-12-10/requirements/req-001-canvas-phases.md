---
title: "Requirement: REQ-001 - Canvas phases"
summary: "A canvas root holds the EventStorming phase, a toolbar selector sets it, and the palette and legend offer the kinds of that phase."
status: "active"
version: "0.10.0"
---
# Requirement: REQ-001 - Canvas phases

**Feature:** 0000010-pain-points-tech-notes
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, I set the canvas phase, so that the palette offers the sticky kinds of that phase.

## Functional Requirements
- Components: board-model for the root and the phase kinds. sync-server for the schema check. canvas-web for the selector, palette, and legend.
- board-model exports `PHASES`, in the order `big-picture`, `process-modelling`, `software-design`.
  - `PHASE_LABELS` maps them to "Big Picture", "Process Modelling", and "Software Design".
  - `DEFAULT_PHASE` holds `big-picture`.
  - `CANVAS_ROOT` holds `canvas`, the name of a new Yjs root of type `Y.Map`.
- board-model exports `PHASE_KINDS`, which lists the kinds of each phase in `STICKY_KINDS` order.
  - `big-picture`: `domain-event`, `actor`, `external-system`, `hotspot`.
  - `process-modelling`: those four plus `command`, `policy`, `read-model`.
  - `software-design`: all eight kinds.
- board-model exports `phaseOf(doc)` and `setPhase(doc, phase)`.
  - `phaseOf` returns the `phase` key of the canvas root. A missing root or key reads as `big-picture`.
  - `setPhase` writes the key in one transaction. An unknown phase throws a `RangeError` and changes nothing.
- `checkRoots` allows the roots `stickies` and `canvas` and refuses every other root.
- The schema check refuses a `canvas` root that holds any key but `phase`, or a `phase` outside `PHASES`.
  - sync-server refuses such an update, as for any other schema failure (ADR-0020).
- canvas-web adds a `select` with the label "Phase" to the canvas toolbar.
  - It lists the three phase labels in `PHASES` order and shows the current phase.
  - An editor or owner changes the phase through it. A viewer sees it disabled.
  - A change syncs to every browser of the canvas through Yjs.
- `KindSelect` and `KindLegend` offer the kinds of the current phase, in `STICKY_KINDS` order.
  - A sticky of a kind outside the phase still renders with its own style.
  - The edit form adds that sticky's kind to its kind options, so the sticky stays editable.
- No write path refuses a kind because of the phase.
- A phase change reaches another browser with p95 below 200 ms on a local run.
- Test: Vitest unit tests in board-model and canvas-web. Vitest integration tests in sync-server through `createSyncServer`.

## Acceptance Criteria
- [ ] AC-1: A canvas with no phase reads Big Picture
  - Given a new canvas, and a 0.9.0 canvas with 3 stickies and no `canvas` root
  - When an editor opens each canvas
  - Then the "Phase" selector reads "Big Picture"
  - And the palette and legend list Domain event, Actor, External system, and Hotspot, in that order
  - And the 0.9.0 canvas keeps its 3 stickies unchanged, with no `canvas` root written on open
- [ ] AC-2: A phase change reaches every browser
  - Given two editors and a viewer with the canvas open, and an `aggregate` sticky on it
  - When one editor sets the phase to "Process Modelling"
  - Then the other browsers read "Process Modelling", with p95 below 200 ms over 50 changes
  - And their palettes list 7 kinds, with Command, Policy, and Read model added
  - And the `aggregate` sticky still renders, and its edit form keeps "Aggregate" as its kind
  - And the viewer's selector stays disabled
- [ ] AC-3: The server checks the canvas root
  - Given a running sync server and an editor connection
  - When the editor writes `phase` "storming", a `colour` key in the canvas root, or a new root `notes`
  - Then the server refuses each update, and `phaseOf` on the server reads the phase before it
  - And a write of `phase` "software-design" passes, and every browser palette lists 8 kinds

## Dependencies
- ADR-0003: the Yjs document shape, which gains the `canvas` root
- ADR-0020: the server schema check
- ADR-0024: phases and technology notes

## Input Validation

- [ ] Input source: the `phase` key of the `canvas` Yjs root, written by browsers, Yjs agents, and the REST route
- [ ] Allowed character pattern: one of `big-picture`, `process-modelling`, `software-design`. Any other value fails the schema check.
- [ ] maximum length: 17 characters, the length of `process-modelling`
- [ ] Failure behaviour: the server refuses the update and the document keeps its phase
- [ ] Logging policy: logs name the canvas and the schema reason. They never show a token.
