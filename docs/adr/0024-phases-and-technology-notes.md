---
title: "ADR 0024: Phases and technology notes"
summary: "A new canvas Yjs root holds the EventStorming phase, which guides the palette and legend but never refuses a kind. Each sticky gains an optional note of at most 500 characters. The canvas file moves to version 2, and REST and MCP gain phase and note access."
status: "proposed"
component: "board-model"
version: "0.10.0"
---
# ADR-0024 - Phases and technology notes

**Feature:** 0000010-pain-points-tech-notes
**Component:** board-model
**Decided by:** agent
**Date:** 2026-12-10T18:14:22Z

## Context

The north star asks that pain points use hotspots and that technology notes attach to elements. It also asks that canvases follow the EventStorming phases of eventstorming.com.

Release 0.9.0 has none of the three. `hotspot` sits in `STICKY_KINDS`, but nothing gathers hotspots. A sticky holds `id`, `kind`, `text`, `x`, `y`, and `createdAt` only. `checkRoots` refuses every Yjs root except `stickies` (ADR-0003, ADR-0020).

The canvas file has format version 1 (ADR-0012). Its parser drops unknown sticky fields. The agent REST API and the MCP server expose stickies only (ADR-0021, ADR-0022).

## Decision

### Phase

This section serves REQ-001, REQ-004, and REQ-005.

- board-model exports `PHASES`: `big-picture`, `process-modelling`, and `software-design`. Their labels read "Big Picture", "Process Modelling", and "Software Design".
- board-model exports `PHASE_KINDS`, the kinds that each phase offers.
  - Big Picture: `domain-event`, `hotspot`, `actor`, `external-system`.
  - Process Modelling: the Big Picture kinds plus `command`, `policy`, `read-model`.
  - Software Design: all 8 kinds.
- A new Yjs root `canvas`, a `Y.Map`, holds one key `phase`. `checkRoots` allows `stickies` and `canvas`.
- The schema check refuses any other key in `canvas` and any phase outside `PHASES`. The server shadow defines the `canvas` map before it applies an update.
- board-model exports `phaseOf(doc)` and `setPhase(doc, phase)`. `phaseOf` reads a missing phase as `big-picture`. `setPhase` throws a `RangeError` for an unknown phase.
- The `canvas` root appears only when a writer first sets the phase.
- The phase guides the palette and legend only. No write path refuses a kind because of the phase. A sticky of another kind still renders and stays editable.
- The edit form adds the current kind of the sticky to the phase kinds. A sticky of another kind keeps its kind on save.
- `GET /api/v1/canvases/{canvasId}/phase` answers `{ "phase": ... }` to any reader.
- `PUT /api/v1/canvases/{canvasId}/phase` takes `{ "phase": ... }` from an editor or owner. A viewer gets 403 `read-only`. An unknown phase, an unknown field, or bad JSON gets 400 `invalid-body`.
- agent-mcp adds `get_phase`, with `readOnlyHint` true, and `set_phase`, with `destructiveHint` false and `idempotentHint` true.
- canvas-web shows a "Phase" select in the toolbar. Editors change it. Viewers see it disabled.

### Technology notes

This section serves REQ-003, REQ-004, and REQ-005.

- Each sticky gains an optional field `note`, a string of at most 500 characters. The limit and rule match `text`.
- `STICKY_FIELDS` and the REST input and patch bodies gain `note`. An empty string clears the note. A note over 500 characters gets 400 `invalid-sticky`.
- A sticky answer holds `note` only when the sticky has one.
- canvas-web adds a "Technology note" textarea to the edit form. A sticky with a note shows a small "T" tag in its top-right corner.
- The accessible list item of the sticky adds "Technology note:" and the note. The browser renders notes as text, never as HTML.
- MCP sticky results keep the UNTRUSTED note, which now covers notes.

### Pain points

This section serves REQ-002 and REQ-004.

- canvas-web adds a "Pain points" button and panel. The panel lists every hotspot, sorted by `y`, then `x`, then `id`. The id breaks ties, so the order stays stable.
- An empty hotspot reads "Untitled hotspot". With no hotspots, the panel reads "No hotspots yet". Choosing one centres the view on it.
- `GET /stickies?kind={kind}` lists the stickies of one kind. A bad or repeated `kind` gets 400 `invalid-query`. `list_stickies` gains an optional `kind`.

### Canvas file version 2

This section serves REQ-003.

- Version 2 adds an optional `note` per sticky and an optional top-level `phase`.
- Export writes version 2. The parser accepts versions 1 and 2 and refuses any other.
- Import sets the phase when the file names one. A file with no phase leaves the canvas phase as it stands.

### Storage

- The phase and the notes live in the canvas document that sync-server owns. No SQL change follows.
- `src/sync-server/docs/migrations/proposed-phase-and-notes.md` records the change as M-007. The change is additive, so the agent decides it.

## Alternatives Considered

Phase store:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Yjs root `canvas` (chosen) | Syncs to every browser with no new channel. The server schema check covers it. | One more root for the update check to allow | Meets the 200 ms target through the existing Yjs path |
| SQL column on `canvases` | Queries see it. No document change. | Browsers need a new push or poll. A migration follows. | Adds a second sync path for one value |
| A special sticky | No schema root change | Mixes a setting into the sticky list. Every reader must skip it. | Pollutes the sticky contract |

Phase effect:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Guides the palette and legend (chosen) | Old stickies stay valid. No write fails after a phase change. | A writer can still add a kind outside the phase | Keeps every existing canvas and agent working |
| Refuses kinds outside the phase | Enforces the method strictly | A phase step back breaks stickies already on the canvas. Agents fail on old canvases. | The design puts kind refusal out of scope |

Default phase for an old canvas:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Big Picture (chosen) | Matches the start of an EventStorming session | An old canvas with commands shows a smaller palette | The palette still renders every kind on the canvas |
| Software Design | An old canvas keeps its full palette | A new canvas opens at the last phase | Breaks the order of the method |

Note shape:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| One field on the sticky (chosen) | One schema field. Moves and deletes with the sticky. | One note per sticky | Meets the need at the lowest cost |
| A separate linked note sticky | Notes show as stickies | Needs links, a new kind, and delete rules | Adds a link model the north star does not ask for |
| A list of notes | Many notes per sticky | Nested Yjs arrays and list limits | The assumption of one note holds for now |

Canvas file change:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Version bump to 2 (chosen) | A reader knows what fields to expect. Version 1 still imports. | Old builds refuse a version 2 file | Keeps the format contract explicit |
| Silent extra fields in version 1 | Old builds read the file | Old builds drop notes and phase without a word | Loses data in silence |

## Affected Components

| Component | Impact |
|-----------|--------|
| board-model | Owns `PHASES`, `PHASE_KINDS`, the `canvas` root, the `note` field, and canvas file version 2 |
| sync-server | Checks the new root and field. Serves `/phase`, the kind filter, and `note` in sticky bodies. |
| canvas-web | Shows the phase select, the phase-aware palette and legend, the pain points panel, and notes |
| agent-mcp | Adds `get_phase`, `set_phase`, a `kind` input, and `note` inputs |
| e2e | Tests phases, pain points, and notes in a browser |

## Consequences

**Positive:**
- A facilitator steers the session through the three phases of the method.
- Hotspots gather into one list of pain points.
- A sticky carries the technology behind it, and agents read and write it.

**Negative:**
- The update check allows a second root, so its rules grow.
- A build before 0.10.0 refuses a version 2 canvas file.
- An old canvas opens at Big Picture and shows a smaller palette than in 0.9.0.

**Risks:**
- Notes can carry prompt text to agents. MCP results mark them as untrusted data.
- A phase change does not reach the event stream or history. A later row covers it.

## Related ADRs

- ADR-0003 - extends
- ADR-0007 - related-to
- ADR-0012 - extends
- ADR-0020 - extends
- ADR-0021 - extends
- ADR-0022 - extends
