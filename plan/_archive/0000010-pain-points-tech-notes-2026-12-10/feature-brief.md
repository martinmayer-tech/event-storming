---
title: "Feature Brief - Hotspots, phases, and tech notes"
summary: "Hotspots gather into a pain points list, technology notes attach to stickies, and each canvas follows an EventStorming phase."
status: "approved"
version: "0.10.0"
---
# Feature Brief - Hotspots, phases, and tech notes

**Feature ID:** 0000010-pain-points-tech-notes

## Business Goal

The north star asks that each map document how a system works, its technology, and its pain points. It also asks that canvases follow the phases of eventstorming.com. Today a hotspot is one more colour, no sticky can carry a technology note, and a canvas has no phase. This row closes those three gaps for people and agents.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Phases | As a facilitator, I set the canvas phase, so that the palette offers the sticky kinds of that phase | must-have | 1 |
| Pain points | As a collaborator, I list every hotspot in a pain points panel and go to one, so that I review the pain points | must-have | 1 |
| Technology notes | As a collaborator, I attach a technology note to a sticky, so that the map records the technology behind it | must-have | 1 |
| REST access | As an agent, I read and set the phase, list hotspots, and read and write notes through the REST API | must-have | 1 |
| MCP access | As an agent, I do the same through MCP tools, so that I need no HTTP code | must-have | 1 |

## Waves

One wave. All five stories share the board-model schema change.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `board-model` | A `note` field on stickies, a `canvas` root with `phase`, the phase kinds, and canvas file version 2 |
| `sync-server` | Schema checks for the new field and root, `GET` and `PUT /phase`, a `kind` filter on `GET /stickies`, and `note` in sticky bodies |
| `canvas-web` | A phase selector, a phase-aware palette, a pain points panel, and a note field with a marker on each sticky |
| `agent-mcp` | Tools `get_phase` and `set_phase`, a `kind` filter on `list_stickies`, and `note` on sticky tools |
| `e2e` | A browser test of phases, pain points, and notes |

### Data Ownership

- `sync-server` keeps owning every canvas document. The phase and the notes live in it.
- No SQL table changes.

### Integration Points

- Browsers and Yjs agents write the phase and notes through the Yjs protocol.
- REST agents use `GET` and `PUT /api/v1/canvases/{canvasId}/phase` and the sticky routes.
- `agent-mcp` calls those routes with its token.

## Stack

No new library.

## Scope Boundaries

### In Scope

- Three phases: Big Picture, Process Modelling, and Software Design.
- A palette and legend that offer the kinds of the current phase.
- A pain points panel that lists hotspots and moves the view to one.
- One technology note of at most 500 characters per sticky.

### Out of Scope

- Phase rules that refuse a kind. The phase guides the palette only, so no agent write breaks.
- Notes on anything but stickies, such as arrows or groups. None exist yet.
- Voting on hotspots.

### Deferred

- Phase changes in the event stream and the history. The phase route serves agents for now.

## Non-Functional Requirements

| Category | Target |
|----------|--------|
| Latency | A phase change reaches another browser with p95 below 200 ms on a local run |
| Compatibility | A 0.9.0 canvas opens unchanged and reads as the Big Picture phase |
| Compatibility | The import accepts canvas files of version 1 and version 2 |
| Accessibility | The note marker and the panel carry text, so colour is not the only cue |

## Constraints and Assumptions

### Constraints

- The schema change adds a field and a root, and removes nothing.
- The phase never blocks a kind, in the browser or the API.

### Assumptions

- Three phases match eventstorming.com guidance for this tool.
- One note per sticky meets the need. A note can hold several lines.

## Scenario Paths

**Happy path:** a facilitator sets the phase to Process Modelling, and every browser's palette adds commands, policies, and read models. A person adds a note "Runs on Kafka" to a domain event. Another person opens **Pain points** and goes to a hotspot.

**First-run path:** a new canvas reads as Big Picture. The pain points panel reads "No hotspots yet".

**Error / sad path:** a viewer sees the phase but cannot change it. A `PUT /phase` with an unknown phase gets `400 invalid-body`. A note over 500 characters gets `400 invalid-sticky`.

**Cross-session continuity:** the phase and notes persist in the canvas document and its export.

## Acceptance Criteria

The requirement files in `plan/current/requirements/` hold the criteria.
