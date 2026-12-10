---
title: "Scope - Hotspots, phases, and tech notes"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.10.0"
---
# Scope - Hotspots, phases, and tech notes

**Feature:** 0000010-pain-points-tech-notes
**Version:** 0.10.0

## In Scope

- A `canvas` Yjs root with one key, `phase`, and board-model exports `PHASES`, `PHASE_LABELS`, `PHASE_KINDS`, `phaseOf`, and `setPhase` (REQ-001, ADR-0024).
- Three phases: Big Picture, Process Modelling, and Software Design. A canvas with no phase reads as Big Picture (REQ-001).
- A schema check that allows the `stickies` and `canvas` roots and a valid `phase` only (REQ-001).
- A "Phase" selector in the toolbar, disabled for viewers, and a palette and legend that offer the kinds of the phase (REQ-001).
- A "Pain points" button and panel that lists hotspots in reading order, goes to one, and updates live (REQ-002).
- A Playwright test of phases, pain points, and notes across two browsers (REQ-002).
- One optional technology note of at most 500 characters per sticky, in the schema, the edit form, and a "T" marker (REQ-003).
- Canvas file version 2 with notes and the phase. The parser reads versions 1 and 2 (REQ-003).
- Routes `GET` and `PUT /api/v1/canvases/{canvasId}/phase`, a `kind` query on `GET /stickies`, and `note` in sticky bodies, in the OpenAPI file at 0.10.0 (REQ-004).
- MCP tools `get_phase` and `set_phase`, `kind` on `list_stickies`, `note` on `add_sticky` and `update_sticky`, and their docs in `docs/agent-mcp.md` (REQ-005).

## Out of Scope

- Phase rules that refuse a sticky kind, in the browser, Yjs, REST, or MCP.
- Notes on anything but stickies, such as arrows or groups.
- Voting on hotspots or ranking pain points.
- More than one note per sticky, or rich text and links in a note.
- A phase per area of the canvas. One canvas holds one phase.
- A SQL change. The phase and notes live in the canvas document.

## Deferred

- Phase changes in the history panel and the event stream. Blocked: a person cannot see who changed the phase or when. An event-stream agent learns a new phase only through `GET /phase`.
