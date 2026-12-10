# Execution Plan - Pain points and technology notes

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000010-pain-points-tech-notes
**Version:** 0.10.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-canvas-phases.md](requirements/req-001-canvas-phases.md) | A `canvas` root holds the phase, and a selector drives a phase-aware palette and legend |
| [req-002-pain-points-panel.md](requirements/req-002-pain-points-panel.md) | A panel lists every hotspot in reading order and moves the view to one, with a Playwright test |
| [req-003-technology-notes.md](requirements/req-003-technology-notes.md) | An optional sticky `note`, its edit field, its marker, and canvas file version 2 |
| [req-004-phase-notes-api.md](requirements/req-004-phase-notes-api.md) | `GET` and `PUT /phase`, a `kind` filter, and `note` in the sticky bodies |
| [req-005-phase-notes-mcp.md](requirements/req-005-phase-notes-mcp.md) | MCP tools `get_phase` and `set_phase`, a `kind` input, and `note` inputs |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | A phase change reaches another browser on a local run | p95 below 200 ms over 50 changes | REQ-001 AC-2 integration test with two Hocuspocus providers |
| NFR-002 | Compatibility | A 0.9.0 canvas opens in 0.10.0 | Stickies unchanged, phase reads Big Picture, no `canvas` root written on open | REQ-001 AC-1 test with a 0.9.0 document state |
| NFR-003 | Compatibility | Canvas file import | Versions 1 and 2 import. Any other version gets "unsupported format or version". | REQ-003 AC-3 board-model test |
| NFR-004 | Security | Schema check of the new root and field | 0 accepted updates with a bad phase, an extra `canvas` key, an extra root, or a note over 500 characters | REQ-001 AC-3 and REQ-003 AC-2 tests |
| NFR-005 | Security | Notes rendered as HTML in the browser | 0. A note of `<b>x</b>` renders as literal text. | REQ-003 AC-2 canvas-web test |
| NFR-006 | Security | Viewer writes to the phase or a note | 0. REST answers 403 `read-only`. Yjs drops the update. | REQ-004 AC-1 and REQ-001 AC-2 tests |
| NFR-007 | Scalability | Note length | at most 500 characters, as for `text` | REQ-003 AC-2 and REQ-004 AC-3 tests |

## API Summary

The full contract is in `src/sync-server/docs/openapi.yaml`, written in P1. All routes sit under `/api/v1/canvases/{canvasId}`. Each gives the same 401, 403, and 404 answers as `GET /stickies`.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | /api/v1/canvases/{canvasId}/phase | 200 `{ phase }`, schema `PhaseBody`. Any reader. A missing phase reads `big-picture`. | 0000010-pain-points-tech-notes |
| PUT | /api/v1/canvases/{canvasId}/phase | Body `{ phase }`. 200 `{ phase }`. Editor or owner. Viewer gets 403 `read-only`. Unknown phase, unknown field, or bad JSON gets 400 `invalid-body`. | 0000010-pain-points-tech-notes |
| GET | /api/v1/canvases/{canvasId}/stickies?kind={kind} | Lists the stickies of one kind. A bad or repeated kind gets 400 `invalid-query`. | 0000010-pain-points-tech-notes |
| POST | /api/v1/canvases/{canvasId}/stickies | Accepts optional `note`. Over 500 characters gets 400 `invalid-sticky`. | 0000010-pain-points-tech-notes |
| PATCH | /api/v1/canvases/{canvasId}/stickies/{stickyId} | Accepts `note`. An empty string clears it. | 0000010-pain-points-tech-notes |

A sticky answer holds `note` only when the sticky has one.

MCP tools in agent-mcp:

| Tool | Input | Route out |
|------|-------|-----------|
| `get_phase` | `{}` | GET `/phase` |
| `set_phase` | `{ phase }` | PUT `/phase` |
| `list_stickies` | `{ kind? }` | GET `/stickies` or `/stickies?kind=` |
| `add_sticky`, `update_sticky` | gain `note?`, at most 500 characters | POST `/stickies`, PATCH `/stickies/{stickyId}` |

## Data Model Summary

The full shape is in `src/sync-server/docs/migrations/proposed-phase-and-notes.md` (M-007) and `src/board-model/docs/data-contract.md`. No SQL change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Sticky `Y.Map` in the `stickies` root | sync-server stores it. board-model functions write it. | gains optional `note`, string of at most 500 characters | Moves and deletes with its sticky |
| `canvas` root `Y.Map` | sync-server stores it. board-model functions write it. | `phase`: `big-picture`, `process-modelling`, or `software-design` | One per canvas document. Absent until a writer sets the phase. |
| Canvas file version 2 | board-model | optional top-level `phase`, optional `note` per sticky | Parser reads versions 1 and 2 |

## Component Interactions

```mermaid
flowchart LR
  Browser[canvas-web] -- "Yjs: stickies + canvas roots" --> Hocus[Hocuspocus]
  Hocus -- "update check: checkRoots, note, phase" --> Check[updateCheck]
  API[sync-server REST] -- "phaseOf, setPhase, listStickies by kind" --> Doc[(canvas document)]
  Hocus --> Doc
  MCP[agent-mcp] -- "GET/PUT /phase, GET /stickies?kind" --> API
  Model[board-model] -. "PHASES, PHASE_KINDS, note, file v2" .-> Browser
  Model -.-> API
```

## Test impact

<!-- rule: piv-template-test-impact-table -->
| Cause | Test | Unit |
|-------|------|------|
| Schema change: `checkRoots` allows the `canvas` root | `src/board-model/test/schema.test.ts:142-190` refuses a root named `extra`. It stays red-free, as `extra` still fails. U1 adds `canvas` cases. | U1 |
| Schema change: `STICKY_FIELDS` gains `note` | `src/board-model/test/schema.test.ts:76` refuses `colour`, and it stays green. `canvas-json.test.ts:64` expects six keys per sticky with no note, and it stays green. | U1 |
| Schema change: canvas file version 2 | `src/board-model/test/canvas-json.test.ts:89` expects version 1 and moves to 2. `:164-167` refuses version 2 and moves to 3. `:296-303` lists the parsed top-level keys, and stays green when no `phase` is present. | U1 |
| Schema change: canvas file version 2 | `src/agent-mcp/test/canvas-file-tools.test.ts:58` and `:79` expect version 1 and move to 2. `:107` refuses version 2 and moves to 3. `:130` imports a version 1 file, and stays green. | U4 |
| Schema change: canvas file version 2 | `src/sync-server/test/canvas-api.test.ts:343` posts version 2 and expects `invalid-canvas-file`. It still fails for its missing fields, but U2 moves it to version 3 to keep its intent. `:573` and `src/sync-server/test/import-sync.test.ts:51` use version 1, and stay green. | U2 |
| Schema change: canvas file version 2 | `src/e2e/tests/json-exchange.spec.ts:87` expects version 1 and moves to 2. | U5 |
| Schema change: update check gains the `canvas` root | `src/sync-server/test/update-check.test.ts:73-74` forge the extra roots `evil` and `evil-text`. Both stay refused. U2 adds `canvas` cases and defines the root in the shadow in `updateCheck.ts`. | U2 |
| Public interface change: routes `GET` and `PUT /phase` | `src/sync-server/test/canvas-api.test.ts:610` probes every spec path, and `:643` checks `docs/agent-api.md`. P1 added `/phase` to `openapi.yaml`, so both fail until U2 adds the routes to `CANVAS_API_ROUTES` and the doc. | U2 |
| Public interface change: `kind` query on `GET /stickies` | none found for `stickies?` or `?kind` in `src/*/test` or `src/e2e/tests` | U2 |
| Public interface change: `note` in sticky bodies and results | none found for `note` in `src/*/test` or `src/e2e/tests`. `src/agent-mcp/test/config.test.ts:185` sends 501 characters of text, and stays green. | U2, U4 |
| Output change: the palette offers the Big Picture kinds by default | `src/canvas-web/test/palette-legend.test.tsx:21-30` `LEGEND_NAMES` lists 8 kinds for the legend and palette at `:78-96`. `:64` picks `command`. Each test sets the phase to Software Design, or expects the 4 Big Picture kinds. | U3 |
| Output change: the edit form kind select follows the phase | `src/canvas-web/test/edit-move-delete.test.tsx:111` picks `policy` at the default phase. The test sets the phase to Software Design first. | U3 |
| Output change: the palette at the default phase | `src/e2e/tests/pan-zoom.spec.ts:20` picks "Command". `src/e2e/tests/shared-changes.spec.ts:90` and `:114` pick "Command" and "Policy". Each spec sets the phase to Software Design first. | U5 |
| Output change: sticky list items gain the note line | `src/canvas-web/test/canvas-page.test.tsx:84` and `edit-move-delete.test.tsx:42` read `.sticky-label`. The note line sits outside `.sticky-label`, so both stay green. | U3 |
| Output change: toolbar gains a "Phase" select and a "Pain points" button | `src/canvas-web/test/canvas-page.test.tsx:150-191` checks named buttons for a viewer and an editor. The new controls carry their own names, so the checks stay green. | U3 |
| Output change: `STICKY_KINDS` stays at 8 | `src/board-model/test/sticky-kinds.test.ts:38`, `src/canvas-web/test/sticky-styles.test.ts:44`, and `src/agent-mcp/test/sticky-tools.test.ts:130` expect 8 kinds. Each stays green. | none |
| Output change: agent-mcp lists 12 tools, not 10 | `src/agent-mcp/test/bin.test.ts:48`, `:76`, and `:110` and `src/agent-mcp/test/docs.test.ts:10-37` name 10 tools. Each moves to 12. | U4 |
| Output change: version 0.10.0 | `src/agent-mcp/test/bin.test.ts:73` expects 0.9.0. P4 ship moves it with the version fields. | P4 ship |
| Output change: `docs/agent-mcp.md` names two more tools and the `/phase` route | `src/agent-mcp/test/docs.test.ts:30-35` checks each named route against `openapi.yaml`. `/phase` is in the spec. | U4 |
| Output change: `docs/`, `README.md` | none found in the test folders. `docs-check.mjs` reads each `docs/manifest/*.yml`. | U2, U4, U6 |
| Path move | none. The run moves no file. | none |
| Workflow job or step edit | none. `ci.yml` stays as it is. | none |
| New test file: board-model Vitest files | `src/board-model/vitest.config.ts` includes `test/**/*.test.ts`. | U1 |
| New test file: sync-server Vitest file | `src/sync-server/vitest.config.ts` includes `test/**/*.test.ts`. | U2 |
| New test file: canvas-web Vitest files | `src/canvas-web/vite.config.ts` includes `test/**/*.test.tsx` and `test/**/*.test.ts`. | U3 |
| New test file: agent-mcp Vitest file | `src/agent-mcp/vitest.config.ts` includes `test/**/*.test.ts`. | U4 |
| New test file: `src/e2e/tests/phases-notes.spec.ts` | `src/e2e/playwright.config.ts` sets `testDir: "tests"`. `pnpm test:e2e` in `ci.yml` picks it up. | U5 |
| Diff reader | none. No unit reads a git diff. | none |
| Hook change | none. No unit changes a hook. | none |

## Branch-point reads

Read from `origin/main` at `723a004`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/index.ts` | b395882 | U1 |
| `src/board-model/src/schema.ts` | b395882 | U1 |
| `src/board-model/src/canvasJson.ts` | d0c135f | U1 |
| `src/board-model/test/schema.test.ts` | b395882 | U1 |
| `src/board-model/test/canvas-json.test.ts` | d0c135f | U1 |
| `src/board-model/test/phases.test.ts` | new | U1 |
| `src/board-model/test/sticky-note.test.ts` | new | U1 |
| `src/board-model/docs/data-contract.md` | d0c135f | U1 |
| `src/board-model/docs/interface-contract.md` | b395882 | U1 |
| `src/board-model/docs/test-coverage.md` | b395882 | U1 |
| `src/sync-server/src/canvasApi.ts` | 723a004 | U2 |
| `src/sync-server/src/updateCheck.ts` | b395882 | U2 |
| `src/sync-server/test/canvas-api.test.ts` | 723a004 | U2 |
| `src/sync-server/test/update-check.test.ts` | b395882 | U2 |
| `src/sync-server/test/phase-notes-api.test.ts` | new | U2 |
| `docs/agent-api.md` | 723a004 | U2 |
| `docs/manifest/agent-api.md.yml` | 723a004 | U2 |
| `src/canvas-web/src/PhaseSelect.tsx` | new | U3 |
| `src/canvas-web/src/PainPointsPanel.tsx` | new | U3 |
| `src/canvas-web/src/KindSelect.tsx` | 6e68cdc | U3 |
| `src/canvas-web/src/KindLegend.tsx` | 6e68cdc | U3 |
| `src/canvas-web/src/StickyEditForm.tsx` | 6e68cdc | U3 |
| `src/canvas-web/src/StickyScene.tsx` | d006896 | U3 |
| `src/canvas-web/src/CanvasPage.tsx` | 723a004 | U3 |
| `src/canvas-web/src/viewport.ts` | b6d89ce | U3 |
| `src/canvas-web/src/styles.css` | 723a004 | U3 |
| `src/canvas-web/src/main.tsx` | 723a004 | U3 |
| `src/canvas-web/test/palette-legend.test.tsx` | d6e1264 | U3 |
| `src/canvas-web/test/edit-move-delete.test.tsx` | d6e1264 | U3 |
| `src/canvas-web/test/viewport.test.ts` | b6d89ce | U3 |
| `src/canvas-web/test/phase-select.test.tsx` | new | U3 |
| `src/canvas-web/test/pain-points-panel.test.tsx` | new | U3 |
| `src/canvas-web/test/technology-note.test.tsx` | new | U3 |
| `src/agent-mcp/src/tools/phase.ts` | new | U4 |
| `src/agent-mcp/src/tools/stickies.ts` | 1fc9f0f | U4 |
| `src/agent-mcp/src/schemas.ts` | 1fc9f0f | U4 |
| `src/agent-mcp/src/server.ts` | 723a004 | U4 |
| `src/agent-mcp/test/phase-tools.test.ts` | new | U4 |
| `src/agent-mcp/test/sticky-tools.test.ts` | 723a004 | U4 |
| `src/agent-mcp/test/canvas-file-tools.test.ts` | 1fc9f0f | U4 |
| `src/agent-mcp/test/bin.test.ts` | 723a004 | U4 |
| `src/agent-mcp/test/docs.test.ts` | 723a004 | U4 |
| `docs/agent-mcp.md` | 723a004 | U4 |
| `docs/manifest/agent-mcp.md.yml` | 723a004 | U4 |
| `src/e2e/tests/phases-notes.spec.ts` | new | U5 |
| `src/e2e/tests/pan-zoom.spec.ts` | d006896 | U5 |
| `src/e2e/tests/shared-changes.spec.ts` | d006896 | U5 |
| `src/e2e/tests/json-exchange.spec.ts` | d006896 | U5 |
| `README.md` | 723a004 | U6 |
| `docs/architecture-overview.md` | 723a004 | U6 |
| `docs/manifest/architecture-overview.md.yml` | d6e1264 | U6 |
| `docs/api-index.md` | 723a004 | U6 |
| `docs/component-registry.md` | 723a004 | U6 |
| `docs/dependency-graph.md` | 723a004 | U6 |
| `docs/decisions-index.md` | 723a004 | U6 |
| `src/board-model/component.yml` | b395882 | U6 |
| `src/sync-server/component.yml` | 723a004 | U6 |
| `src/sync-server/docs/data-contract.md` | 723a004 | U6 |
| `src/sync-server/docs/interface-contract.md` | 723a004 | U6 |
| `src/sync-server/docs/test-coverage.md` | 723a004 | U6 |
| `src/canvas-web/component.yml` | 723a004 | U6 |
| `src/canvas-web/docs/data-contract.md` | d6e1264 | U6 |
| `src/canvas-web/docs/interface-contract.md` | 723a004 | U6 |
| `src/canvas-web/docs/test-coverage.md` | 723a004 | U6 |
| `src/agent-mcp/component.yml` | 723a004 | U6 |
| `src/agent-mcp/docs/interface-contract.md` | 723a004 | U6 |
| `src/agent-mcp/docs/test-coverage.md` | 723a004 | U6 |
| `src/e2e/component.yml` | 723a004 | U6 |
| `src/e2e/docs/test-coverage.md` | 723a004 | U6 |

`src/sync-server/docs/openapi.yaml` reads `723a004` on `origin/main`. P1 changes it on this branch, and no unit edits it. `src/sync-server/docs/migrations/proposed-phase-and-notes.md` exists on this branch only, from P1.

## Units

Each test goes RED before its code goes GREEN. A test that pins behaviour the code already has proves its oracle first. A planted fault must turn it red.

### U1 - Phases, notes, and canvas file v2 (board-model, REQ-001 and REQ-003 model side)

- `index.ts` exports `PHASES`, `PHASE_LABELS`, `PHASE_KINDS`, `DEFAULT_PHASE`, `CANVAS_ROOT`, `isPhase`, `phaseOf(doc)`, and `setPhase(doc, phase)`.
  - `phaseOf` reads `big-picture` for a missing root or key. It never creates the root.
  - `setPhase` writes in one transaction. An unknown phase throws a `RangeError` and changes nothing.
- `index.ts` exports `MAX_STICKY_NOTE_LENGTH` (500). `Sticky` gains optional `note`. `addSticky` and `updateSticky` take `note`. An empty note deletes the key.
- `schema.ts`: `STICKY_FIELDS` and `INPUT_FIELDS` gain `note`. `checkStickyValue` checks its type and length.
  - `checkRoots` allows `stickies` and `canvas`. A new `checkCanvasRoot` refuses any key but `phase` and any phase outside `PHASES`.
  - `checkChangedStickies` runs `checkCanvasRoot` when the roots name `canvas`.
  - `parseStickyInput` and `parseStickyPatch` accept `note`.
- `canvasJson.ts`: `CANVAS_FORMAT_VERSION` moves to 2. The parser accepts versions 1 and 2. Export writes `phase` and each `note`. Import sets the phase when the file names one.
- `phases.test.ts`: REQ-001 AC-1 and AC-3 model side, with a 0.9.0 document state.
- `sticky-note.test.ts`: REQ-003 AC-2 model side and AC-3, with versions 1, 2, and 3.
- `schema.test.ts` and `canvas-json.test.ts` follow the Test impact rows.
- `src/board-model/docs/` data contract, interface contract, and test coverage describe the change.

### U2 - Routes, filter, and schema wiring (sync-server, REQ-004, REQ-001 AC-3 server side)

- `updateCheck.ts`: the shadow defines `CANVAS_ROOT` as a map before it applies an update, as quirk Q1 needs. `collectChanges` names the `canvas` root.
- `canvasApi.ts` adds `getPhase` and `setPhase` to `CANVAS_API_ROUTES`. `setPhase` is a write route, so a viewer gets 403 `read-only`.
  - `PUT /phase` takes `{ phase }` only. An unknown phase, an unknown field, or bad JSON gets 400 `invalid-body`.
  - `GET /stickies` reads one `kind`. A bad or repeated kind gets 400 `invalid-query`.
  - Sticky bodies carry `note` through the U1 parsers. A note over 500 characters gets 400 `invalid-sticky`.
- `docs/agent-api.md` adds a "Phase routes" section, so `canvas-api.test.ts:643` passes. `docs/manifest/agent-api.md.yml` lists it.
- `phase-notes-api.test.ts`: REQ-004 AC-1 to AC-3 and REQ-001 AC-2 latency, p95 below 200 ms over 50 changes between two providers.
- `update-check.test.ts`: REQ-001 AC-3 and REQ-003 AC-2 server side.

### U3 - Phase select, palette, pain points, and notes (canvas-web, REQ-001, REQ-002 AC-1 and AC-2, REQ-003 AC-1)

- `PhaseSelect.tsx`: a select labelled "Phase" in the toolbar. Editors change it through `setPhase`. Viewers see it disabled. It observes the `canvas` root.
- `KindSelect.tsx` and `KindLegend.tsx` take a list of kinds. The palette and legend offer `PHASE_KINDS[phase]`.
  - The edit form adds the current kind of the sticky to its options, so a sticky of another kind stays editable.
- `PainPointsPanel.tsx` opens from a "Pain points" button. It lists hotspots top to bottom, then left to right.
  - An empty hotspot reads "Untitled hotspot". No hotspots reads "No hotspots yet". The list updates live.
  - The list sorts by `y`, then `x`, then `id`. Choosing one centres the view on it through a new `centreOn` in `viewport.ts`.
- `StickyEditForm.tsx` gains a "Technology note" textarea. `StickyScene.tsx` draws a "T" tag in the top-right corner of a sticky with a note.
- `CanvasPage.tsx` adds "Technology note: …" to the list item, outside `.sticky-label`. Notes render as text nodes only.
- `main.tsx` changes only if the toolbar wiring needs it.
- U3 codes against `openapi.yaml` and calls no new route. All browser state flows through Yjs.
- `phase-select.test.tsx`, `pain-points-panel.test.tsx`, `technology-note.test.tsx`, and `viewport.test.ts` cover each case with a fake session.

### U4 - MCP tools (agent-mcp, REQ-005)

- `tools/phase.ts` registers `get_phase` (`readOnlyHint` true) and `set_phase` (`destructiveHint` false, `idempotentHint` true). It codes against `openapi.yaml`.
- `tools/stickies.ts` and `schemas.ts`: `list_stickies` gains optional `kind`. `add_sticky` and `update_sticky` gain optional `note`, at most 500 characters.
  - The UNTRUSTED note names notes as well as text.
- `server.ts` calls `registerPhaseTools`.
- `bin.test.ts` and `docs.test.ts` move from 10 tools to 12. `canvas-file-tools.test.ts` follows the version 2 rows.
- `docs/agent-mcp.md` adds a "Phases" section and names both tools and the `/phase` route. `docs/manifest/agent-mcp.md.yml` lists the section.
- `phase-tools.test.ts`: round trips against a stub HTTP server that answers in the `openapi.yaml` shapes, plus bad input with 0 requests.
- The batch-end suite covers the tools against the real U2 routes.

### U5 - Browser test (e2e, REQ-002 AC-3)

- `phases-notes.spec.ts`: an editor sets the phase, and a second browser sees the palette change.
- The editor adds two hotspots and a note. The pain points panel lists both, and choosing one centres the view.
- The note marker and the "Technology note" list line show in the second browser.
- `pan-zoom.spec.ts`, `shared-changes.spec.ts`, and `json-exchange.spec.ts` follow the Test impact rows.
- The Playwright `webServer` starts the sync server on port 1234 with memory storage, and Vite on port 5173.

### U6 - Living docs

- `README.md`, `docs/architecture-overview.md`, `docs/api-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, and `docs/decisions-index.md` describe phases, pain points, and notes.
- `docs/architecture-overview.md` gains a "Phases and notes" section. `docs/manifest/architecture-overview.md.yml` lists it.
- `src/sync-server/docs/data-contract.md` adds the `note` row, the Canvas root table, and the M-007 row.
- Each touched component updates its `component.yml`, interface contract, and test coverage.
- Version fields stay for P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/index.ts`, `src/board-model/src/schema.ts`, `src/board-model/src/canvasJson.ts`, `src/board-model/test/schema.test.ts`, `src/board-model/test/canvas-json.test.ts`, `src/board-model/test/phases.test.ts`, `src/board-model/test/sticky-note.test.ts`, `src/board-model/docs/data-contract.md`, `src/board-model/docs/interface-contract.md`, `src/board-model/docs/test-coverage.md` | 1 | Every later unit imports the board-model exports that U1 adds | none |
| U2 | U1 | `src/sync-server/src/canvasApi.ts`, `src/sync-server/src/updateCheck.ts`, `src/sync-server/test/canvas-api.test.ts`, `src/sync-server/test/update-check.test.ts`, `src/sync-server/test/phase-notes-api.test.ts`, `docs/agent-api.md`, `docs/manifest/agent-api.md.yml` | 2 | none | none |
| U3 | U1 | `src/canvas-web/src/PhaseSelect.tsx`, `src/canvas-web/src/PainPointsPanel.tsx`, `src/canvas-web/src/KindSelect.tsx`, `src/canvas-web/src/KindLegend.tsx`, `src/canvas-web/src/StickyEditForm.tsx`, `src/canvas-web/src/StickyScene.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/viewport.ts`, `src/canvas-web/src/styles.css`, `src/canvas-web/src/main.tsx`, `src/canvas-web/test/palette-legend.test.tsx`, `src/canvas-web/test/edit-move-delete.test.tsx`, `src/canvas-web/test/viewport.test.ts`, `src/canvas-web/test/phase-select.test.tsx`, `src/canvas-web/test/pain-points-panel.test.tsx`, `src/canvas-web/test/technology-note.test.tsx` | 2 | none | none |
| U4 | U1 | `src/agent-mcp/src/tools/phase.ts`, `src/agent-mcp/src/tools/stickies.ts`, `src/agent-mcp/src/schemas.ts`, `src/agent-mcp/src/server.ts`, `src/agent-mcp/test/phase-tools.test.ts`, `src/agent-mcp/test/sticky-tools.test.ts`, `src/agent-mcp/test/canvas-file-tools.test.ts`, `src/agent-mcp/test/bin.test.ts`, `src/agent-mcp/test/docs.test.ts`, `docs/agent-mcp.md`, `docs/manifest/agent-mcp.md.yml` | 2 | none | none |
| U5 | U2, U3 | `src/e2e/tests/phases-notes.spec.ts`, `src/e2e/tests/pan-zoom.spec.ts`, `src/e2e/tests/shared-changes.spec.ts`, `src/e2e/tests/json-exchange.spec.ts` | 3 | none | port:1234, port:5173, port:8080 |
| U6 | U2, U3, U4 | `README.md`, `docs/architecture-overview.md`, `docs/manifest/architecture-overview.md.yml`, `docs/api-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/decisions-index.md`, `src/board-model/component.yml`, `src/sync-server/component.yml`, `src/sync-server/docs/data-contract.md`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/canvas-web/component.yml`, `src/canvas-web/docs/data-contract.md`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `src/agent-mcp/component.yml`, `src/agent-mcp/docs/interface-contract.md`, `src/agent-mcp/docs/test-coverage.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md` (living docs unit) | 3 | none | none |

- No file appears in two units.
- `pnpm-lock.yaml`: no unit changes it, as the run adds no library.
- Packages export their TypeScript sources, so no unit shares build output.
- Ports: the sync-server and agent-mcp Vitest suites start servers on port 0. Only U5 binds ports 1234, 5173, and 8080.
- The test database: no unit adds a database suite. U2, U3, and U4 run their tests with `TEST_DATABASE_URL` unset. The full suite runs at each batch end.
- U3 and U4 code against `openapi.yaml`, which P1 wrote. U4 tests the new routes against a stub server, so it needs no U2 route at write time. The batch-end suite runs them against the U2 routes.
- The agent-mcp harness imports the sync-server source. A U4 test that hits the real `/phase` routes waits for the batch-end suite.

## Assumptions

Each is a risk item with likelihood: medium.

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | Three phases match eventstorming.com guidance for this tool | A later row adds phases to `PHASES` |
| A-002 | One note per sticky meets the need | A later row turns `note` into a list |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |
