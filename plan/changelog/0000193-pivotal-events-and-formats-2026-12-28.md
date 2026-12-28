# Changelog (0000193-pivotal-events-and-formats, 28 Dec 2026)

**Feature:** Pivotal events and formats
**Version:** 0.46.0
**PR:** [#220](https://github.com/martinmayer-tech/event-storming/pull/220)

## What changed

- Big Picture, Process Modelling, and Software Design now read as workshop formats everywhere people and agents see them (ADR-0198).
- `GET` and `PUT /format` read and set the format. The `/phase` routes and the list field `phase` stay as deprecated aliases.
- The MCP server adds `get_format` and `set_format`. `get_phase` and `set_phase` still work, and their descriptions say "Deprecated".
- The canvas file writes `workshopFormat`. Import still reads `phase` from older files.
- A pivotal event names no phase. The lane shows each pivotal event by its own text, and the label editor is gone.
- `pivotalLabel` and `set_pivotal_label` still work for connected agents. A label marks the event pivotal, and the server keeps no text.
- The Pivotal events lane is a visible band right of the tool rail. It shows whenever the board holds a pivotal event, with counts of pivotal events off screen.
- Faint shading in the lane marks the phases, the unnamed spans between pivotal lines.
- The board summary lists pivotal events in order and describes the spans between them.
- The MCP prompts and method guide ask for 4 or 5 real pivotal events and forbid events invented to mark a phase.

## Why

The human said that phases and pivotal events differ, and asked to follow the book for both. The human also could not find the Pivotal events lane on the live board.

## Deviations

- The Yjs key and the database column keep the name `phase`, so saved boards need no migration.
- The lane draws no arrows from a pivotal event to downstream frames. People draw those with the connectors of ADR-0190.
- Lane labels are plain text. Only the edge marks centre the view.
- Backlog entry 0000192 stays open. This change fixes none of its four items.

## Validation results

- board-model passed 416, agent-mcp 277, canvas-web 866, e2e vitest 173, and sync-server 575 with 115 PostgreSQL and Keycloak cases skipped locally.

## Skipped phases

None
