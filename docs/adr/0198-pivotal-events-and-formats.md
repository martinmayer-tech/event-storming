---
title: "ADR 0198: Workshop formats, and pivotal events that name no phase"
summary: "Big Picture, Process Modelling, and Software Design become workshop formats in every text a person or agent reads. A pivotal event shows its own text in a visible lane, and phases are the unnamed spans between pivotal events."
status: "partly superseded"
component: "board-model"
version: "0.1.0"
---
# ADR-0198 - Workshop formats, and pivotal events that name no phase

**Decided by:** the human said on 2026-12-28 that phases and pivotal events differ, and asked to follow the book for both. The agent chose the design.
**Date:** 2026-12-28
**Status note:** ADR-0199 supersedes the Pivotal events lane and its phase shading. The strip did not follow the book. The rest of this decision stands.

## Context

The app used "phase" for two things. The canvas setting Big Picture, Process Modelling, or Software Design was the phase (ADR-0024). A pivotal event also carried a "phase label" in the Pivotal events lane (ADR-0197).

The book "Introducing EventStorming" calls the three settings workshop formats. It keeps "phase" for a stage of the business flow. A pivotal event is one of a handful of the most significant domain events. It marks the move from one business phase to the next. The book gives a phase no name of its own. Lanes, milestones, and chapter labels give named groups, and the board already has lanes, labels, and frames.

The human also could not find the Pivotal events lane on the live board. The tool rail covered its title, it had no background, and it vanished when no pivotal event was on screen.

## Decision

- Every text a person or agent reads calls the setting a workshop format. That covers the top bar, the home page, the tutorial, the REST API, the MCP tools, the board summary, and the guides.
- The Yjs canvas root keeps the key `phase`, and the database keeps its `phase` column. Saved boards need no migration.
- board-model exports `FORMATS`, `Format`, `FORMAT_LABELS`, `DEFAULT_FORMAT`, `FORMAT_KINDS`, `isFormat`, `formatOf`, and `setFormat`. The old phase names stay as deprecated aliases.
- `GET` and `PUT /api/v1/canvases/{canvasId}/format` take `{ format }`. The `/phase` routes stay as deprecated aliases with `{ phase }`. Canvas list entries hold `format`, and `phase` as a deprecated copy.
- The canvas file stays version 2 and writes `workshopFormat`. The top-level key `format` already names the file type. Import reads `workshopFormat`, or `phase` from older files.
- The MCP server adds `get_format` and `set_format`. `get_phase` and `set_phase` stay, and their descriptions start with "Deprecated".
- A pivotal event carries no phase label. No sticky read, export, or answer holds `pivotalLabel`, and `setPivotalLabel` is gone.
- Old stored labels still pass the schema check, and readers drop them. Any write to the pivotal flag deletes an old label in the same transaction. Import drops a label from an older file.
- The REST bodies and the MCP tools still accept `pivotalLabel`, so connected agents keep working. A string marks a domain event pivotal, and the text goes nowhere. Null changes nothing. `set_pivotal_label` stays as a deprecated tool that marks the event pivotal.
- The Pivotal events lane shows each pivotal event by its own text above its boundary line, with no editor. It is a surface band with a border and the bar elevation. It starts right of the tool rail and shows whenever the board holds a pivotal event. Edge marks count the pivotal events off screen on each side, and a press centres the nearest one.
- Faint alternating shading in the lane marks the phases as unnamed spans between pivotal lines. No named phase object exists.
- The board summary lists pivotal events in order and describes the spans as "before A", "A to B", and "after B".
- The MCP prompts and method guide ask for 4 or 5 real pivotal events from the board. They forbid events invented to mark a phase, and point to lanes, labels, or frames for named groups.

## Alternatives

- Renaming the Yjs key and the database column would match the new word in storage too. It would need a migration of every saved board for a name that no person sees.
- A version 3 canvas file would mark the change clearly. Older importers would then refuse new files, and a new key in version 2 costs nothing.
- Removing `get_phase`, `set_phase`, and `pivotalLabel` at once would break agents that people already connected. Deprecated aliases keep them working.
- A named phase object between pivotal events would let people title each stage. The book has no such object, and lanes, labels, and frames already name groups.
- Arrows from each pivotal event to the frames downstream follow the book's online advice. The connectors of ADR-0190 already draw them, so the lane adds none.

## Consequences

- People and agents see one meaning for "phase": a stage of the flow between pivotal events.
- Older agents keep working, and their phase labels leave no trace on the board.
- The deprecated routes, tools, and fields stay until a later decision removes them.
- ADR-0197 no longer describes the lane or the phase label, and this ADR replaces those two points.
