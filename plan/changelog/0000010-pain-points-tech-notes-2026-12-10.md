# Changelog (0000010-pain-points-tech-notes, 10 DEC 2026)

**Feature:** Pain points and technology notes
**Version:** 0.10.0
**PR:** [#12](https://github.com/martinmayer-tech/event-storming/pull/12). The north-star skill sets the link in its post-merge commit.

## What changed

- Each canvas follows one EventStorming phase: Big Picture, Process Modelling, or Software Design.
  - A **Phase** select in the toolbar sets it for every browser on the canvas.
  - The palette and legend offer the kinds of the current phase. The phase blocks no kind on any write path.
  - A canvas with no stored phase, such as one from 0.9.0, reads as Big Picture.
- A **Pain points** button opens a panel that lists every hotspot in reading order. Choosing one centres the view on it.
- Each sticky can hold one technology note of up to 500 characters.
  - The edit form has a note field, and the canvas draws a "T" marker on each sticky with a note.
  - The sticky list shows the note as "Technology note: …".
- The sync server checks the new `canvas` root and the `note` field on every Yjs update. It refuses an unknown phase, an extra key, and a note that is too long or not text.
- New REST routes `GET` and `PUT /api/v1/canvases/{canvasId}/phase`. `GET /stickies` takes a `kind` filter. Sticky bodies and results carry `note`.
- The canvas file moves to version 2, with the phase and notes. Import still reads version 1.
- The event stream carries notes in `sticky.added` and `sticky.updated`. A cleared note reads as `""`.
- The MCP server adds `get_phase` and `set_phase`. `list_stickies` takes `kind`, and `add_sticky` and `update_sticky` take `note`.

## Why

The north star asks for a canvas where people and agents map a system, its technology, and its pain points. Phases guide a workshop through the method of eventstorming.com. The pain points panel and the notes record where the system hurts and what runs it.

## Deviations

- A note-only edit first sent no event stream message. P2 added `note` to the stream fields to match the `StickyPatch` schema.
- The security review found two gaps, and P3 fixed them with tests:
  - S-001: the `get_changes` MCP tool now warns that notes, as well as text, come from other people.
  - S-002: a cleared note now reaches the stream as `note: ""`, not as empty changes.
- The e2e spec checks the note through the sticky list line. The "T" marker draws only inside the PixiJS canvas, and unit tests cover it.
- A phase change still leaves no history entry and no stream event. The design defers both.

## Validation results

- 792 tests pass and 1 skips in a clean clone with PostgreSQL. Lint, type checks, and the build pass in every package.
- The running software verified 15 criteria. The "passes in CI" clause waits for this PR's CI run.
- A phase change reached other browsers with p95 near 30 ms, against a 200 ms target.
- No critical or high security finding. S-003 (the body cap for escaped JSON) goes to backlog 0000019.

## Skipped phases

None
